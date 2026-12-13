import { useEffect, useRef, useState } from 'react';
import { formatAxis, niceTicks } from '../utils/chart.js';

// A single-series column chart drawn with SVG.
// data: [{ key, label, value, detail }]. Hover or focus a column for its value;
// the same numbers are available as a table under the chart.
const HEIGHT = 220;
const PAD = { top: 12, right: 8, bottom: 28, left: 52 };
const MAX_BAR = 24;

function columnPath(x, y, w, h) {
  if (h <= 0) return '';
  const r = Math.min(4, w / 2, h);
  // rounded top corners, square at the baseline
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

export default function BarChart({ data, formatValue, title, emptyText = 'No sales in this period yet.' }) {
  const wrap = useRef(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const max = Math.max(0, ...data.map((d) => d.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const band = innerW / data.length;
  const barW = Math.min(MAX_BAR, band * 0.6);
  const y = (v) => PAD.top + innerH - (v / top) * innerH;
  // Show only as many x labels as fit (about one per 46px)
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 46)));
  const current = active === null ? null : data[active];

  return (
    <div className="chart" ref={wrap}>
      <svg width={width} height={HEIGHT} role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="chart-grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="chart-axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
              {formatAxis(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = PAD.left + band * i + band / 2;
          const h = Math.max(0, PAD.top + innerH - y(d.value));
          return (
            <g key={d.key}>
              <path className={`chart-bar ${active === i ? 'active' : ''}`} d={columnPath(cx - barW / 2, y(d.value), barW, h)} />
              {/* every n-th label, plus the latest one, never two crowded together */}
              {(i === data.length - 1 || (i % labelEvery === 0 && data.length - 1 - i >= labelEvery)) && (
                <text className="chart-axis" x={cx} y={HEIGHT - 8} textAnchor="middle">
                  {d.label}
                </text>
              )}
              {/* Hit target: the whole column band, larger than the bar itself */}
              <rect
                className="chart-hit"
                x={PAD.left + band * i}
                y={PAD.top}
                width={band}
                height={innerH}
                tabIndex={0}
                aria-label={`${d.label}: ${formatValue(d.value)}${d.detail ? `, ${d.detail}` : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            </g>
          );
        })}
        <line className="chart-baseline" x1={PAD.left} x2={width - PAD.right} y1={PAD.top + innerH} y2={PAD.top + innerH} />
      </svg>

      {max === 0 && <p className="chart-empty muted small">{emptyText}</p>}

      {current && (
        <div
          className="chart-tooltip"
          style={{
            left: Math.min(Math.max(PAD.left + band * active + band / 2, 70), width - 70),
            top: Math.max(0, y(current.value) - 8),
          }}
        >
          <strong>{current.label}</strong>
          <span>{formatValue(current.value)}</span>
          {current.detail && <span className="muted">{current.detail}</span>}
        </div>
      )}

      <details className="chart-table">
        <summary>Show as table</summary>
        <table className="table">
          <thead>
            <tr>
              <th>Period</th>
              <th>Sales</th>
              <th>Orders</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}>
                <td>{d.label}</td>
                <td>{formatValue(d.value)}</td>
                <td>{d.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
