import { useState } from 'react';
import './manifold.css';

// Real prompts from the follow-up's tested set, each picked to be typical of its condition's average
// (picked and rerun by ioi-frequency/blog_examples.py -> out/blog_examples.md). Each readout gives the number
// for this sentence and the average it stands for. GPT-2 small unless a case says otherwise.

type Tok = string | { t: string; kind: 'io' | 'lure' };

interface Case {
  label: string;
  prompt: Tok[];
  outcome: string;
}

const io = (t: string) => ({ t, kind: 'io' as const });
const lure = (t: string) => ({ t, kind: 'lure' as const });

const four = (w: Tok): Tok[] => ['When Warren, Tony, Perry, and', io('Barbara'), 'were at the garden, Perry was with', w, ', and Tony was with'];

const CASES: Case[] = [
  {
    label: 'clean',
    prompt: ['While Rico and', io('Charles'), 'were working at the garden, Rico gave a snack to'],
    outcome:
      'picks Charles, 4.40 logits ahead of Rico. averaged over 1,168 names, 15 sentence templates and both name orders, the right name wins 97 to 98% of the time, by about 4 logits.',
  },
  {
    label: 'rare name',
    prompt: ['After Duncan and', io('Scarlett'), 'went to the hospital, Duncan gave a ring to'],
    outcome:
      "Scarlett is in the rarest fifth of the tested names by Pile count, and gpt-2 still picks Scarlett, by 4.11 logits. in that fifth the right name wins 97 to 98% of the time, the same as for common names.",
  },
  {
    label: 'swap order',
    prompt: ['While', io('Charles'), 'and Rico were working at the garden, Rico gave a snack to'],
    outcome:
      'with the right name first, the gap here is 3.39 instead of 4.40. on average it is 3.47 when the right name comes first and 4.29 when it comes second.',
  },
  {
    label: 'four names',
    prompt: four(lure('Warren')),
    outcome:
      "picks Warren, the object of the earlier clause, over Barbara (centred logits +0.77 vs +0.55). over 168,192 prompts gpt-2 picks the earlier object 41% of the time and the right name 37% (chance is 25%).",
  },
  {
    label: 'extra mention',
    prompt: ['Earlier,', io('Barbara'), 'laughed and everyone smiled.', ...four('Warren')],
    outcome:
      'one extra mention lowers Barbara by 0.23 logits in gpt-2 and raises Barbara by 1.22 in gpt-neo-125M. averaged over 14,016 prompts the changes are −0.33 and +0.53, so "more mentions, less likely" isn\'t a rule.',
  },
];

const boxStyle = (kind: 'io' | 'lure') => ({
  padding: '0 0.2em',
  borderRadius: 2,
  color: 'var(--ink)',
  border: kind === 'io' ? '1px solid var(--ink)' : '1px dashed var(--ink-dim)',
});

export default function IoiPerturb() {
  const [k, setK] = useState(0);
  const c = CASES[k];

  return (
    <div className="mt-demo">
      <div className="mt-controls" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
        <label className="mt-ctrl">
          <span>perturbation</span>
          <div className="mt-seg" style={{ flexWrap: 'wrap' }}>
            {CASES.map((x, i) => (
              <button key={x.label} className={k === i ? 'on' : ''} onClick={() => setK(i)}>
                {x.label}
              </button>
            ))}
          </div>
        </label>
      </div>

      <p style={{ fontFamily: 'var(--mono)', fontSize: '0.9rem', lineHeight: 1.9, margin: '1rem 0', color: 'var(--ink-dim)' }}>
        {c.prompt.map((p, i) => (
          <span key={i}>
            {i > 0 && !(typeof p === 'string' && p.startsWith(',')) ? ' ' : ''}
            {typeof p === 'string' ? p : <span style={boxStyle(p.kind)}>{p.t}</span>}
          </span>
        ))}{' '}
        <span style={{ color: 'var(--ink-faint)' }}>___</span>
      </p>

      <p className="mt-readout" style={{ textAlign: 'left' }}>
        <strong>measured</strong>: {c.outcome}
      </p>
      <p className="mt-readout mt-hint" style={{ textAlign: 'left', fontSize: '0.72rem', margin: '0.5rem 0 0' }}>
        real prompts from the tested set, picked to be typical. gpt-2 small unless noted. solid = the right answer, dashed = the name it picks instead.
      </p>
    </div>
  );
}
