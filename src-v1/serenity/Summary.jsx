import React from 'react';
import { cx } from './Button.jsx';
import { Value } from './Content.jsx';

// Lighthouse local widgets for the top of a list page (Dec 10, 2026), after Kevin Dukkon, the same as Home/KPI and the KPI
// strip of the Home lab (Figma 🔗 Components, Home widgets, 1050:8232): one bordered card (Surface/Default, Stroke/Subtle,
// Corner radius/Container/M) with the numbers side by side, a vertical Separator between them, the label over the number
// (Body/Medium, Text/Secondary) and an optional line under it (Body/Small). Stacked below 768. Not a Serenity component:
// Serenity has Stat (number over label), so this stays local, as the Home widgets do.

// Home/KPI: label, number (Home/Metric/Medium 24/32 Semi Bold), an optional description; tone colours only the number.
export function Kpi({ label, value, desc, tone, id }) {
  return (
    <div className="lh-kpi">
      <p className="lh-kpi-label text-body-medium" id={id}>{label}</p>
      <p className={cx('lh-kpi-value num', tone && `lh-kpi-value--${tone}`)}><Value>{value}</Value></p>
      {desc && <p className="lh-kpi-desc text-body-small num">{desc}</p>}
    </div>
  );
}

// The card: an optional heading row (title and a period on the right), the KPI cells, and an optional footer (a SplitBar).
export function KpiStrip({ label, title, aside, items, children }) {
  return (
    <section className="lh-kpi-card" aria-label={label || title}>
      {(title || aside) && (
        <div className="lh-kpi-head">
          {title && <h2 className="text-label-strong-medium">{title}</h2>}
          {aside && <p className="text-body-small lh-secondary num lh-kpi-aside">{aside}</p>}
        </div>
      )}
      <div className="lh-kpi-strip" style={{ '--lh-kpi-count': items.length }}>
        {items.map((k) => <div key={k.label} className="lh-kpi-cell"><Kpi {...k} /></div>)}
      </div>
      {children && <div className="lh-kpi-foot">{children}</div>}
    </section>
  );
}

// SplitBar: one bar split by share (a Meter with parts), each part a Chart categorical or status colour, and the legend
// under it (dot, name, value). The bar is a picture of the legend, so it is hidden from screen readers; the legend is a list.
export function SplitBar({ label, items }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <div className="lh-split" role="group" aria-label={label}>
      <div className="lh-split-bar" aria-hidden="true">
        {items.filter((i) => i.value > 0).map((i) => <span key={i.label} className="lh-split-part motion-feedback-value" style={{ flexGrow: i.value / total, background: i.color }} />)}
      </div>
      <ul className="lh-split-legend">
        {items.map((i) => (
          <li key={i.label} className="text-body-small">
            <span className="lh-split-dot" style={{ background: i.color }} aria-hidden="true" />
            <span className="lh-secondary">{i.label}</span>
            <span className="num lh-split-value">{i.display}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
