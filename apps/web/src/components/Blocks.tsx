import { useState } from "react";
import type { Block, Card, ChartBlock } from "../../../server/src/shared/types.ts";
import { Icon } from "./Icon.tsx";

export const site = "https://iamparis.eu";
/** A site path as an address, or the external one. */
export const hrefOf = (to: { path?: string; url?: string }) =>
  to.path ? `${site}${to.path}` : to.url;

const number = (value: number) =>
  value.toLocaleString("en", { maximumSignificantDigits: Math.abs(value) >= 1000 ? 4 : 3 });
const width = 640;
const height = 230;
const edge = { left: 56, right: 14, top: 12, bottom: 26 };

/** Round axis values that cover the data and zero when the data comes near it. */
function ticks(low: number, high: number): number[] {
  const from = low > 0 && low < high * 0.6 ? 0 : low;
  const span = high - from || Math.abs(high) || 1;
  const power = 10 ** Math.floor(Math.log10(span / 4));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => span / s <= 5)!;
  const list: number[] = [];
  for (let i = Math.floor(from / step); ; i++) {
    list.push(Number((i * step).toPrecision(12)));
    if (i * step >= high) return list.length > 1 ? list : [...list, (i + 1) * step];
  }
}

/** One line per series over the years, the range across models behind it, values on hover. */
function Lines({ chart }: { chart: ChartBlock }) {
  const [at, setAt] = useState<number>();
  const { years, series, bands = [] } = chart;
  const values = [
    ...series.flatMap((s) => s.values),
    ...bands.flatMap((b) => [...b.low, ...b.high]),
  ].filter((v): v is number => v !== null);
  if (!values.length) return null;
  const axis = ticks(Math.min(...values), Math.max(...values));
  const [bottom, top] = [axis[0], axis.at(-1)!];
  const [first, last] = [years[0], years.at(-1)!];
  const x = (year: number) =>
    edge.left + ((year - first) / (last - first || 1)) * (width - edge.left - edge.right);
  const y = (value: number) =>
    edge.top + (1 - (value - bottom) / (top - bottom)) * (height - edge.top - edge.bottom);
  const path = (points: (readonly [number, number])[]) =>
    points.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join("");
  const line = (list: (number | null)[]) =>
    list.flatMap((v, i) => (v === null ? [] : [[x(years[i]), y(v)] as const]));
  const every = Math.ceil(years.length / 7);
  const nearest = (clientX: number, box: DOMRect) => {
    const target = ((clientX - box.left) / box.width) * width;
    return years.reduce((a, b) => (Math.abs(x(b) - target) < Math.abs(x(a) - target) ? b : a));
  };
  const index = at === undefined ? -1 : years.indexOf(at);
  return (
    <div className="plot">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={[chart.title, chart.caption].filter(Boolean).join(". ")}
        onPointerMove={(e) => setAt(nearest(e.clientX, e.currentTarget.getBoundingClientRect()))}
        onPointerLeave={() => setAt(undefined)}
      >
        {axis.map((value) => (
          <g key={value}>
            <line
              className="grid"
              x1={edge.left}
              x2={width - edge.right}
              y1={y(value)}
              y2={y(value)}
            />
            <text x={edge.left - 8} y={y(value) + 4} textAnchor="end">
              {number(value)}
            </text>
          </g>
        ))}
        {years.map((year, i) =>
          i % every ? null : (
            <text key={year} x={x(year)} y={height - 6} textAnchor="middle">
              {year}
            </text>
          ),
        )}
        {bands.map((band) => {
          const slot = series.findIndex((s) => s.group === band.group);
          const area = [...line(band.high), ...line(band.low).reverse()];
          return slot < 0 || !area.length ? null : (
            <path key={band.group} className={`band series-${slot % 8}`} d={`${path(area)}Z`} />
          );
        })}
        {index >= 0 && (
          <line className="cross" x1={x(at!)} x2={x(at!)} y1={edge.top} y2={height - edge.bottom} />
        )}
        {series.map((s, i) => (
          <g key={s.id} className={`series-${i % 8}`}>
            <path className={`line ${s.emphasis ? "strong" : ""}`} d={path(line(s.values))} />
            {line(s.values)
              .slice(-1)
              .map(([a, b]) => (
                <circle key="end" cx={a} cy={b} r={4} />
              ))}
          </g>
        ))}
      </svg>
      {index >= 0 && (
        <div
          className={`plot-tip ${x(at!) > width / 2 ? "left" : ""}`}
          style={{ left: `${(x(at!) / width) * 100}%` }}
        >
          <strong>{at}</strong>
          {series.map((s, i) =>
            s.values[index] === null ? null : (
              <span key={s.id}>
                <i className={`swatch series-${i % 8}`} /> {s.label}
                <b>{number(s.values[index]!)}</b>
              </span>
            ),
          )}
        </div>
      )}
      {series.length > 1 && (
        <div className="legend">
          {series.map((s, i) => (
            <span key={s.id}>
              <i className={`swatch series-${i % 8}`} /> {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** One bar per series and year, each with its value; names stand beside the bars. */
function Bars({ chart }: { chart: ChartBlock }) {
  const bars = chart.series.flatMap((s) =>
    s.values.flatMap((value, i) =>
      value === null
        ? []
        : [
            {
              key: `${s.id}|${i}`,
              label: chart.years.length > 1 ? `${s.label}, ${chart.years[i]}` : s.label,
              value,
            },
          ],
    ),
  );
  const low = Math.min(0, ...bars.map((b) => b.value));
  const span = Math.max(0, ...bars.map((b) => b.value)) - low || 1;
  return (
    <ul className="bar-list">
      {bars.map((bar) => (
        <li key={bar.key} title={`${bar.label}: ${number(bar.value)} ${chart.unitShort}`}>
          <span>{bar.label}</span>
          <span className="bar-track">
            <i
              className={bar.value < 0 ? "below" : ""}
              style={{
                left: `${((Math.min(0, bar.value) - low) / span) * 100}%`,
                width: `${(Math.abs(bar.value) / span) * 100}%`,
              }}
            />
          </span>
          <b>{number(bar.value)}</b>
        </li>
      ))}
    </ul>
  );
}

function CardItem({ card }: { card: Card }) {
  return (
    <div className="study">
      <span className="study-project">{[card.kind, ...(card.meta ?? [])].join(" · ")}</span>
      <strong>{card.title}</strong>
      {card.summary && <p>{card.summary}</p>}
      {card.reason && (
        <span className="chips">
          <span className="matched">{card.reason}</span>
        </span>
      )}
      <span className="app-links">
        {card.path && (
          <a href={`${site}${card.path}`} target="_blank" rel="noreferrer">
            Open the page <Icon name="openInNew" />
          </a>
        )}
        {card.url && (
          <a href={card.url} target="_blank" rel="noreferrer">
            {card.kind === "tool" ? "Open the tool" : "Open the site"} <Icon name="openInNew" />
          </a>
        )}
      </span>
    </div>
  );
}

/** One piece of evidence under an answer. */
export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "stats":
      return (
        <dl className="stats">
          {block.items.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
              {item.detail && <small>{item.detail}</small>}
            </div>
          ))}
        </dl>
      );
    case "chart":
      return (
        <figure className="chart">
          <figcaption>
            <strong>{block.title}</strong>
            <small>{block.unit}</small>
          </figcaption>
          {block.kind === "line" && block.years.length > 1 ? (
            <Lines chart={block} />
          ) : (
            <Bars chart={block} />
          )}
          {block.caption && <small>{block.caption}</small>}
        </figure>
      );
    case "table":
      return (
        <div>
          {block.title && <h4>{block.title}</h4>}
          <div className="table-scroll">
            <table className="words">
              <thead>
                <tr>
                  {block.columns.map((column, i) => (
                    <th key={i} className={column.numeric ? "numeric" : ""}>
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className={block.columns[j]?.numeric ? "numeric" : ""}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <small className="source">{block.caption}</small>}
        </div>
      );
    case "cards":
      return (
        <div>
          {block.title && <h4>{block.title}</h4>}
          <div className="studies">
            {block.items.map((card, i) => (
              <CardItem key={i} card={card} />
            ))}
          </div>
          {block.more && (
            <a className="more" href={`${site}${block.more.path}`} target="_blank" rel="noreferrer">
              {block.more.label} <Icon name="arrowRight" />
            </a>
          )}
        </div>
      );
    case "list":
      return (
        <div>
          {block.title && <h4>{block.title}</h4>}
          <ul className="facts">
            {block.items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      );
  }
}
