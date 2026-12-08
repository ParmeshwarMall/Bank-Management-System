import { useState } from "react";
import { rupees } from "./AdminKit";

// Small SVG charts with no library. Colours come from CSS variables (see AdminPages.css).
const W = 640;
const H = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 56 };
const innerW = W - PAD.left - PAD.right;
const innerH = H - PAD.top - PAD.bottom;

// A round top value and ticks, so the axis reads 0, 5,000, 10,000 and not 0, 4,731.
const niceScale = (max) => {
  if (max <= 0) return { top: 1, ticks: [0, 1] };
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = [1, 2, 2.5, 5, 10].map((m) => m * step).find((v) => v >= max);
  return { top, ticks: [0, top / 2, top] };
};

const short = (n) => (n >= 1e7 ? `${n / 1e7}Cr` : n >= 1e5 ? `${n / 1e5}L` : n >= 1e3 ? `${n / 1e3}k` : String(n));
const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function Frame({ scale, labels, children, onLeave }) {
  const every = Math.ceil(labels.length / 6);
  const y = (v) => PAD.top + innerH - (v / scale.top) * innerH;
  return (
    <svg className="viz-svg" viewBox={`0 0 ${W} ${H}`} role="img" onMouseLeave={onLeave}>
      {scale.ticks.map((t) => (
        <g key={t}>
          <line className="viz-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
          <text className="viz-axis" x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{short(t)}</text>
        </g>
      ))}
      {labels.map((l, i) =>
        i % every === 0 ? (
          <text key={l} className="viz-axis" x={PAD.left + (innerW / labels.length) * (i + 0.5)} y={H - 8} textAnchor="middle">{l}</text>
        ) : null
      )}
      {children(y)}
    </svg>
  );
}

function Legend({ items }) {
  return (
    <p className="viz-legend">
      {items.map(([cls, label]) => (
        <span key={label}><i className={`viz-key ${cls}`}></i>{label}</span>
      ))}
    </p>
  );
}

// "Show as a table" for people who cannot read colour or want the exact figures.
function DataTable({ head, rows }) {
  return (
    <details className="viz-table">
      <summary>View as a table</summary>
      <div className="ad-table-wrap">
        <table className="ad-table">
          <thead><tr>{head.map((h, i) => <th key={h} className={i ? "is-num" : ""}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>{r.map((c, i) => <td key={i} className={i ? "is-num" : ""}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Tip({ text }) {
  return text ? <div className="viz-tip" role="status">{text}</div> : <div className="viz-tip viz-tip-idle">Hover over a bar for the figures.</div>;
}

// Money in (blue) and money out (orange), side by side for each day.
export function FlowChart({ days, labelIn = "Money in", labelOut = "Money out" }) {
  const [hover, setHover] = useState(null);
  const scale = niceScale(Math.max(0, ...days.flatMap((d) => [d.in, d.out])));
  const slot = innerW / days.length;
  const bar = Math.max(2, slot / 2 - 2);
  const tip = hover != null && `${dayLabel(days[hover].day)}: ${labelIn} ${rupees(days[hover].in)}, ${labelOut} ${rupees(days[hover].out)}`;
  return (
    <figure className="viz">
      <Legend items={[["viz-in", labelIn], ["viz-out", labelOut]]} />
      <Frame scale={scale} labels={days.map((d) => dayLabel(d.day))} onLeave={() => setHover(null)}>
        {(y) =>
          days.map((d, i) => {
            const x = PAD.left + slot * i;
            const top = (v) => Math.min(y(v), PAD.top + innerH - (v > 0 ? 2 : 0));
            return (
              <g key={d.day} onMouseEnter={() => setHover(i)}>
                <rect className="viz-hit" x={x} y={PAD.top} width={slot} height={innerH} />
                <rect className="viz-in" x={x + slot / 2 - bar - 1} y={top(d.in)} width={bar} height={PAD.top + innerH - top(d.in)} rx="2" />
                <rect className="viz-out" x={x + slot / 2 + 1} y={top(d.out)} width={bar} height={PAD.top + innerH - top(d.out)} rx="2" />
              </g>
            );
          })
        }
      </Frame>
      <Tip text={tip} />
      <DataTable head={["Day", labelIn, labelOut]} rows={days.filter((d) => d.in || d.out).map((d) => [dayLabel(d.day), rupees(d.in), rupees(d.out)])} />
    </figure>
  );
}

// One line: the balance at the end of each day.
export function BalanceLine({ days }) {
  const [hover, setHover] = useState(null);
  const scale = niceScale(Math.max(0, ...days.map((d) => d.balance)));
  const slot = innerW / days.length;
  return (
    <figure className="viz">
      <Frame scale={scale} labels={days.map((d) => dayLabel(d.day))} onLeave={() => setHover(null)}>
        {(y) => (
          <>
            <polyline
              className="viz-line"
              points={days.map((d, i) => `${PAD.left + slot * (i + 0.5)},${y(d.balance)}`).join(" ")}
            />
            {days.map((d, i) => (
              <g key={d.day} onMouseEnter={() => setHover(i)}>
                <rect className="viz-hit" x={PAD.left + slot * i} y={PAD.top} width={slot} height={innerH} />
                {hover === i && <circle className="viz-dot" cx={PAD.left + slot * (i + 0.5)} cy={y(d.balance)} r="5" />}
              </g>
            ))}
          </>
        )}
      </Frame>
      <Tip text={hover != null && `${dayLabel(days[hover].day)}: balance ${rupees(days[hover].balance)}`} />
    </figure>
  );
}

// One series of columns, e.g. new accounts per week.
export function ColumnChart({ items, noun }) {
  const [hover, setHover] = useState(null);
  const scale = niceScale(Math.max(0, ...items.map((d) => d.value)));
  const slot = innerW / items.length;
  const bar = Math.max(4, slot - 10);
  return (
    <figure className="viz">
      <Frame scale={scale} labels={items.map((d) => d.label)} onLeave={() => setHover(null)}>
        {(y) =>
          items.map((d, i) => {
            const top = Math.min(y(d.value), PAD.top + innerH - (d.value > 0 ? 2 : 0));
            return (
              <g key={d.label} onMouseEnter={() => setHover(i)}>
                <rect className="viz-hit" x={PAD.left + slot * i} y={PAD.top} width={slot} height={innerH} />
                <rect className="viz-in" x={PAD.left + slot * i + (slot - bar) / 2} y={top} width={bar} height={PAD.top + innerH - top} rx="3" />
              </g>
            );
          })
        }
      </Frame>
      <Tip text={hover != null && `Week ending ${items[hover].label}: ${items[hover].value} ${noun}`} />
    </figure>
  );
}

// Horizontal bars, labelled directly: for a short ranked list.
export function RankBars({ items }) {
  const max = Math.max(1, ...items.map((d) => d.value));
  return (
    <ol className="viz-rank">
      {items.map((d) => (
        <li key={d.key}>
          <span className="viz-rank-name">{d.label}</span>
          <span className="viz-rank-track"><span className="viz-in" style={{ width: `${Math.max(2, (d.value / max) * 100)}%` }}></span></span>
          <span className="viz-rank-val">{rupees(d.value)}</span>
        </li>
      ))}
    </ol>
  );
}
