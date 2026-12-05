// Chart props for the IOI follow-up post. Numbers come from ioi.json, written by
// ioi-frequency/blog_data.py from the result files; only the wording lives here.
import d from './ioi.json';
import type { BarsProps } from '../components/Bars';

const f = (v: number, n = 2) => v.toFixed(n).replace('-', '−');
const s = (v: number, n = 2) => (v > 0 ? '+' : '') + f(v, n);
const G = 'GPT-2 small';
const N = 'GPT-Neo-125M';
const FOUR = 'When Warren, Tony, Perry, and Barbara were at the garden, ';
const q = d.quintiles;

export const quintiles: BarsProps = {
  caption: 'two names: how often the right name wins',
  series: [G, N],
  min: 0,
  max: 100,
  digits: 1,
  unit: '%',
  mark: { v: 50, label: 'coin flip' },
  lead: 'After Duncan and Scarlett went to the hospital, Duncan gave a ring to',
  views: {
    '': {
      rows: ['rarest fifth', 'second fifth', 'middle fifth', 'fourth fifth', 'most common fifth'].map((label, i) => ({
        label,
        v: [q.gpt2.acc[i], q['gpt-neo-125M'].acc[i]],
        note: `the right name wins ${f(q.gpt2.acc[i], 1)}% of the time in GPT-2 and ${f(q['gpt-neo-125M'].acc[i], 1)}% in Neo, by ${f(q.gpt2.ld[i])} and ${f(q['gpt-neo-125M'].ld[i])} logits on average.`,
      })),
    },
  },
  hint: 'example from the rarest fifth; 1,168 names, 15 templates, both orders; fifths by the Pile count of the rarer name in each pair',
};

const T = d.tug;
const measures: [keyof typeof T, string][] = [['log_pile', 'Pile'], ['log_said', '"<Name> said"'], ['log_births', 'US births']];
export const tug: BarsProps = {
  caption: 'GPT-2 small: extra logits for a name 10× more common',
  groups: [{ label: 'how common, counted by', options: measures.map((m) => m[1]) }],
  min: -0.5,
  max: 2,
  views: Object.fromEntries(
    measures.map(([k, label]) => [
      label,
      {
        rows: [
          { label: 'no names in the prompt', v: [T[k].namefree], note: `with role nouns ("the doctor and the nurse") in place of the names, GPT-2 still scores a common name higher, by ${f(T[k].namefree)} logits per 10× (all 1,168 names).` },
          { label: 'real prompt, every head on', v: [T[k].clean], note: `in real two-name prompts the preference is only ${f(T[k].clean)} per 10× (584 held-out names).` },
          { label: 'remove 9 counter heads', v: [T[k].counter], note: `resample-ablate 9.0, 9.6, 9.8, 10.0, 10.1, 10.10, 11.3, 11.6 and 11.9, and it climbs to ${f(T[k].counter)}. Six of them are name movers or backups in Wang et al.'s circuit.` },
          { label: 'remove 4 pro heads', v: [T[k].pro], note: `ablate 9.9, 10.2, 10.6 and 11.1 instead and it falls to ${s(T[k].pro)}.` },
        ],
      },
    ]),
  ),
};

const A = d.order_attn;
const L = d.order_ld.gpt2;
export const order: BarsProps = {
  caption: 'GPT-2 small: attention from the last word to the right name',
  series: ['right name second', 'right name first'],
  min: 0,
  max: 1,
  lead: 'While Rico and Charles were working at the garden, Rico gave a snack to',
  views: {
    '': {
      rows: (['9.6', '9.9', '9.8'] as const).map((h) => ({
        label: `head ${h}`,
        v: [A[h].later, A[h].first],
        note: `${f(A[h].later)} when the right name comes second, ${f(A[h].first)} when it comes first.`,
      })),
      note: `across all 1,168 names the average gap is ${f(L.later)} with the right name second and ${f(L.first)} with it first. On the held-out names, copying these three heads' outputs from one order into the other closes ${Math.round(d.order_patch['O-movers'] * 100)}% of the order gap; heads 10.7 and 11.10 push back.`,
    },
  },
  hint: 'attention and patching on 584 held-out names',
};

const roles = [['w', 'Barbara, the right name'], ['x', 'Perry, earlier subject'], ['y', 'Warren, earlier object'], ['z', 'Tony, final subject']] as const;
const F4 = d.four;
export const four: BarsProps = {
  caption: 'four names: how often each one is the top pick of the four',
  series: [G, N],
  min: 0,
  max: 60,
  digits: 1,
  unit: '%',
  mark: { v: 25, label: 'chance' },
  lead: FOUR + 'Perry was with Warren, and Tony was with',
  views: {
    '': {
      rows: roles.map(([k, label]) => ({
        label,
        v: [F4.gpt2[k].won, F4['gpt-neo-125M'][k].won],
        note: `top pick in ${f(F4.gpt2[k].won, 1)}% of prompts in GPT-2 and ${f(F4['gpt-neo-125M'][k].won, 1)}% in Neo; its logit sits ${s(F4.gpt2[k].centred)} and ${s(F4['gpt-neo-125M'][k].centred)} from the average of the four.`,
      })),
    },
  },
  hint: `names rotate through every role, ${F4.gpt2.n.toLocaleString('en')} prompts per model`,
};

const P = d.phrase;
const PA = d.phrase_ablation;
const conds = [
  ['orig', 'original', 'Perry was with Warren, and Tony was with'],
  ['near_match', 'object nearer, phrase repeats', 'Perry sat next to Warren, and Tony sat next to'],
  ['near_nomatch', 'object nearer, no repeat', 'Perry sat next to Warren, and Tony was with'],
  ['far_match', 'subject nearer, phrase repeats', 'next to Warren sat Perry, and Tony sat next to'],
  ['far_nomatch', 'subject nearer, no repeat', 'next to Warren sat Perry, and Tony was with'],
] as const;
export const phrase: BarsProps = {
  caption: 'four names: how far the earlier object (Warren) is ahead of the earlier subject (Perry)',
  groups: [{ label: 'show', options: ['both models', 'GPT-2 without induction heads'] }],
  min: 0,
  max: 1.5,
  views: {
    'both models': {
      series: [G, N],
      rows: conds.map(([k, label, text]) => ({
        label,
        v: [P.gpt2[k], P['gpt-neo-125M'][k]],
        lead: FOUR + text,
        note: `Warren leads Perry by ${f(P.gpt2[k])} logits in GPT-2 and ${f(P['gpt-neo-125M'][k])} in Neo.`,
      })),
    },
    'GPT-2 without induction heads': {
      series: ['every head on', 'layer 5 to 7 induction heads removed'],
      rows: conds.map(([k, label, text]) => ({
        label,
        v: [PA[k].clean, PA[k].ablated],
        lead: FOUR + text,
        note: `${f(PA[k].clean)} with every head on, ${f(PA[k].ablated)} with 5.0, 5.1, 5.5, 6.9, 7.2 and 7.10 resample-ablated at the last word.`,
      })),
      note: 'run on a sample of 1,500 prompts, so the starting values differ a little from the other view. I picked the layer range after seeing which heads scored as induction heads.',
    },
  },
};

const R = d.rep;
const repRoles = [['w', 'Barbara', 'the right name'], ['x', 'Perry', 'earlier subject'], ['y', 'Warren', 'earlier object'], ['z', 'Tony', 'final subject']] as const;
const forms = { subject: (n: string) => `Earlier, ${n} laughed and ${n} smiled. `, object: (n: string) => `Earlier, someone waved to ${n} and smiled at ${n}. ` };
export const repetition: BarsProps = {
  caption: "change in the repeated name's logit, against the same prompt with no extra mention",
  groups: [
    { label: 'model', options: [G, N] },
    { label: 'extra mention as', options: ['subject', 'object'] },
  ],
  series: ['1 extra mention', '2 extra mentions'],
  min: -0.5,
  max: 2,
  views: Object.fromEntries(
    ([['gpt2', G], ['gpt-neo-125M', N]] as const).flatMap(([m, mn]) =>
      (['subject', 'object'] as const).map((form) => [
        `${mn} / ${form}`,
        {
          rows: repRoles.map(([k, name, role]) => {
            const r = R[m][form][k];
            return {
              label: `repeat ${name}, ${role}`,
              v: [r.k1, r.k2],
              lead: forms[form](name) + FOUR + 'Perry was with Warren, and Tony was with',
              note: `one extra mention changes ${name}'s logit by ${s(r.k1)}, two by ${s(r.k2)}.`,
            };
          }),
        },
      ]),
    ),
  ),
  hint: 'shown with two extra mentions; for one, either of them is swapped for "everyone", and for none, both are',
};

const two = [
  { label: '0 to 3 duplicate-token', note: '0.1, 0.10, 3.0 notice that a name has come up before (Wang et al.)' },
  { label: '5 to 6 induction', note: '5.5, 5.8, 5.9, 6.9 help mark the repeated name (Wang et al.)' },
  { label: '7 to 8 S-inhibition', note: '7.3, 7.9, 8.6, 8.10 tell the late heads to skip the repeated name (Wang et al.)' },
  { label: '9 to 11 name movers', note: 'copy the right name to the output, and look harder at it when it comes second; that is the word-order preference (9.6, 9.9, 9.8, checked on held-out names)' },
  { label: '9 to 11 counter and pro heads', note: 'nine heads copy rare names harder and cancel most of the pull toward common names, four push the other way (checked on held-out names)' },
  { label: 'output', note: 'a pull toward common names that is there with no names in the prompt at all; I have not found where it comes from' },
];
const fourRows = [
  { label: '0 to 3 duplicate-token', note: 'patching them suggests an extra mention pushes a name down here, and something later pushes it back up (one run)' },
  { label: '5 to 7 induction', note: 'copy the name that followed the earlier copy of the final phrase, "was with Warren" (one run)' },
  { label: '7 to 8 S-inhibition', note: 'carried over from Wang et al., not retested here: steer away from the repeated names' },
  { label: '9 to 11 name movers', note: 'no longer single out the right name; they spread their attention over the candidates (one run)' },
  { label: '10 to 11 negative heads', note: '10.7 and 11.10 push the earlier object back down a little (one run)' },
  { label: 'output', note: 'the earlier object is the top pick more often than the right name' },
];
export const circuit = {
  caption: 'GPT-2 small, layer by layer: where each pull enters',
  views: { 'two names': two, 'four names': fourRows },
};
