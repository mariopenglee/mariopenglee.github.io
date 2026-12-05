import { useState } from 'react';
import './manifold.css';

// Generic horizontal bar chart in ink tokens. Up to two series per row: the first filled, the second outlined.
// Optional toggle groups pick a view; a view's key is its selected options joined by ' / ' ('' with no groups).
// Tap a row to read its note. Values left of zero draw leftward from the zero line.

export interface BarRow {
  label: string;
  v: number[];
  note?: string;
  lead?: string; // a prompt to show while this row is selected
}

export interface BarView {
  rows: BarRow[];
  series?: string[];
  note?: string;
  lead?: string;
}

export interface BarsProps {
  caption: string;
  views: Record<string, BarView>;
  groups?: { label: string; options: string[] }[];
  series?: string[];
  min: number;
  max: number;
  digits?: number;
  unit?: string;
  mark?: { v: number; label: string }; // dashed reference line (not `ref`, which React strips)
  lead?: string;
  hint?: string;
}

export default function Bars({ caption, views, groups = [], series, min, max, digits = 2, unit = '', mark, lead, hint }: BarsProps) {
  const [sel, setSel] = useState(groups.map(() => 0));
  const [row, setRow] = useState(0);
  const view = views[groups.map((g, i) => g.options[sel[i]]).join(' / ')];
  const r = view.rows[Math.min(row, view.rows.length - 1)];
  const names = view.series ?? series ?? [];
  const x = (v: number) => ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * 100;
  const zero = x(0);
  const fmt = (v: number) => (v > 0 && min < 0 ? '+' : '') + v.toFixed(digits).replace('-', '−') + unit;
  const prompt = r.lead ?? view.lead ?? lead;

  return (
    <div className="mt-demo">
      {groups.length > 0 && (
        <div className="mt-controls" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', marginBottom: '1rem' }}>
          {groups.map((g, gi) => (
            <label key={g.label} className="mt-ctrl">
              <span>{g.label}</span>
              <div className="mt-seg" style={{ flexWrap: 'wrap' }}>
                {g.options.map((o, oi) => (
                  <button key={o} className={sel[gi] === oi ? 'on' : ''} onClick={() => setSel(sel.map((s, i) => (i === gi ? oi : s)))}>
                    {o}
                  </button>
                ))}
              </div>
            </label>
          ))}
        </div>
      )}

      {prompt && (
        <p style={{ fontFamily: 'var(--mono)', fontSize: '0.85rem', lineHeight: 1.7, margin: '0 0 1rem', color: 'var(--ink-dim)' }}>
          {prompt} <span style={{ color: 'var(--ink-faint)' }}>___</span>
        </p>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--ink-faint)', marginBottom: '0.6rem' }}>
        <span>{caption}</span>
        {names.length > 1 && (
          <span style={{ display: 'flex', gap: '0.9rem' }}>
            {names.map((n, i) => (
              <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '0.9rem', height: '0.5rem', background: i === 0 ? 'var(--ink-dim)' : 'transparent', border: '1px solid var(--ink-dim)', boxSizing: 'border-box' }} />
                {n}
              </span>
            ))}
          </span>
        )}
      </div>

      {view.rows.map((b, i) => {
        const on = r === b;
        const ink = on ? 'var(--ink)' : 'var(--ink-faint)';
        return (
          <button
            key={b.label}
            onClick={() => setRow(i)}
            style={{ display: 'block', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', padding: '0.3rem 0', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: '0.78rem', color: on ? 'var(--ink)' : 'var(--ink-dim)' }}
          >
            <span style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <span>{b.label}</span>
              <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{b.v.map(fmt).join(' / ')}</span>
            </span>
            <span style={{ position: 'relative', display: 'block', height: `${0.45 * b.v.length + 0.1}rem` }}>
              {min < 0 && <span style={{ position: 'absolute', left: `${zero}%`, top: 0, bottom: 0, zIndex: 1, borderLeft: '1px solid var(--ink-faint)' }} />}
              {mark && <span style={{ position: 'absolute', left: `${x(mark.v)}%`, top: '-0.15rem', bottom: '-0.15rem', zIndex: 1, borderLeft: '1px dashed var(--ink-dim)' }} />}
              {b.v.map((v, j) => (
                <span
                  key={j}
                  style={{
                    position: 'absolute',
                    top: `${j * 0.45}rem`,
                    height: '0.4rem',
                    left: `${Math.min(zero, x(v))}%`,
                    width: `${Math.abs(x(v) - zero)}%`,
                    background: j === 0 ? ink : 'transparent',
                    border: `1px solid ${ink}`,
                    boxSizing: 'border-box',
                  }}
                />
              ))}
            </span>
          </button>
        );
      })}

      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '0.68rem', color: 'var(--ink-faint)', marginTop: '0.2rem' }}>
        <span>{`${min}${unit}`.replace('-', '−')}</span>
        {mark && <span>dashed: {mark.label}</span>}
        <span>{`${max}${unit}`}</span>
      </div>

      {r.note && (
        <p className="mt-readout" style={{ textAlign: 'left' }}>
          <strong>{r.label}</strong>: {r.note}
        </p>
      )}
      {view.note && (
        <p className="mt-readout" style={{ textAlign: 'left', marginTop: '0.5rem' }}>
          {view.note}
        </p>
      )}
      <p className="mt-readout mt-hint" style={{ textAlign: 'left', fontSize: '0.72rem', margin: '0.5rem 0 0' }}>
        {hint ? `${hint} · ` : ''}tap a row
      </p>
    </div>
  );
}
