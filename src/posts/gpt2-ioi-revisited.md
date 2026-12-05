---
title: Revisiting GPT-2's indirect object identification circuit
date: 2026-12-05
summary: A follow-up to my 2022 notes on GPT-2's indirect object identification (IOI) circuit: how common a name is barely matters, and with four names GPT-2 goes by role and repeated phrases.
---

In summer 2022 I spent a few months at Redwood Research, advised by Buck
Shlegeris, perturbing the inputs to GPT-2 small's indirect object identification
(IOI) circuit to see what breaks ([original post](#/blog/gpt2-ioi),
[notebooks](https://github.com/mariopenglee/GPT2IOInotebooks)). IOI is the task
in "When John and Mary went to the store, John gave a drink to ___", where the
model should say Mary.
[Wang et al. 2022](https://arxiv.org/abs/2211.00593) reverse-engineered the
circuit GPT-2 small uses for it (the paper came out that November; Buck is
one of its authors, I'm not):
attention heads that find the duplicated name, suppress it, and copy the other
one. My question back then was whether that circuit is doing IOI or running a
routine that happens to work on the sentences it was measured on.

I compared GPT-2 small with GPT-Neo-125M (EleutherAI's model of about the same
size) and wrote down a few things. Common names seemed to win when they
shouldn't. GPT-2 was happy to pick the subject as its own object ("Josh went
with Josh"). And with four names, where the answer is the one name without a
partner, GPT-2 did much worse than Neo and seemed to fall back on simple rules,
like picking the nearest name or the one that fits a repeated pattern, and
avoiding a name it had seen more often. In December 2026 I went back on my own to
find out which of those notes would hold up.

## the idea

Reading the notes again, I thought GPT-2 had two shortcuts running next to the
circuit: a pull toward common names, and a pull toward whichever name sits
closest to the end. With two names the circuit should be sure enough of the
answer for the shortcuts not to matter much. With four names it wouldn't be,
and I expected the shortcuts to take over from each other, with whichever had
the stronger case deciding the answer. I also wanted to check the other two
rules from the notes along the way: the repeated pattern, and avoiding a name
that's been mentioned more.

## how I tested it

Back then I'd used seven names in one fixed order, and with that I couldn't
tell "this name is common" apart from "this name is John". So I wanted the
first step to be behavioral and wide: 1,168 first names that are one token
each, put into pairs across many sentence templates and in both orders. I
don't know exactly what GPT-2 was trained on, so I counted how common each name
is three ways (in the Pile, as "<Name> said", and in US birth records), and I
kept Neo in every run, since it was trained on the Pile and for it the Pile
count is the real thing.

Then, for each effect that held up, I went into the circuit. I used direct
logit attribution to find the heads that push a name up or down at the last
word, and then resample ablation (swapping a head's output for its output on a
different prompt) and patching (copying a head's output from one prompt into
another) to test whether those heads actually carry the effect. To keep myself
from finding heads that only fit the names I happened to look at, I picked the
frequency and word-order heads on half the names and tested them on the other
half.

Some charts below use logit differences, the gap between the model's raw scores
for two names (a gap of 4 makes the right name about 50 times more likely).
Tap a row in any chart to see the numbers behind it.

## common names barely matter, because GPT-2 cancels them

The first surprise was how little name frequency changes the answer. In both
models I found the rarest names in the set get picked correctly just as often
as the most common ones.

[[demo:ioi-quintiles]]

It would be easy to read that as "frequency doesn't matter", but it isn't
quite that. If I swap the names for role nouns ("the doctor and the nurse"),
GPT-2 still scores common names much higher, with no names in the prompt at
all. So the preference is there, and something in the circuit is hiding it. I
traced that to a set of nine late heads, most of them name movers or backups
from Wang et al.'s circuit, that copy rare names harder than common ones. When
I remove them, the preference comes back several times over. Four other heads,
including one of the main name movers, push the other way. So I'd call it a tug of
war, where in normal prompts the heads cancel most of a preference GPT-2
already has.

[[demo:ioi-tug]]

I still don't know where the preference itself comes from. My best candidate
is the prediction-head bias, since
[Kobayashi et al. 2023](https://arxiv.org/abs/2305.18294) tied it to word
frequency.

## the later name, not the nearest

I found the second shortcut even with two names: GPT-2 is more confident when
the right name comes second. The same late heads carry it, but in a different
way. Frequency changes how hard they copy a name, while order changes which
name they look at. Three name movers attend more to the right name when it
comes second, and when I copy their outputs from one order into the other, the
whole gap closes and a bit more. Two negative heads push back, one of them the
copy-suppression head from
[McDougall et al. 2023](https://arxiv.org/abs/2310.04625). Both this and the
frequency result held on the held-out names. I haven't found where the
preference for the later name starts.

[[demo:ioi-order]]

With four names the right answer's lead gets thin, and that's where I expected
the shortcuts to decide. I used "When Warren, Tony, Perry, and Barbara were at the garden, Perry was
with Warren, and Tony was with", where the answer is Barbara: Perry is the subject of the earlier clause, Warren is its object, and
Tony is the final subject. GPT-2 picks Warren more often than Barbara. Neo does
better, but by much less than I'd thought. I still get the big old gap on the
original seven names, so it came from the small sample rather than a bug.

[[demo:ioi-four]]

Warren is also the nearer of the two names in the earlier clause, so this
could still be "pick the nearest name". To pull role and distance apart, I rewrote
the clause so the subject comes last ("next to Warren sat Perry"), with and
without repeating the final phrase. Warren, the object, stays ahead in every
version in both models. Nearness helps a little in GPT-2, and in Neo the
object actually does better when the subject is nearer. So I'd now say
what I called nearness is mostly role: both models prefer the earlier object
over the earlier subject. I can't tell yet whether the subject goes down or the object
goes up.

[[demo:ioi-phrase]]

## repeated phrases may run through induction heads

The repeated pattern held up in GPT-2. When the final phrase repeats the one
before Warren ("sat next to Warren, and Tony sat next to"), Warren gets a
boost. That's the shape induction heads look for: having seen [A][B], they
attend to [B] at a later [A] and predict it
([Olsson et al. 2022](https://arxiv.org/abs/2209.11895)). Two of Wang et al.'s
induction heads look from the last word back to Warren much more when the
phrase repeats. When I remove the middle-layer heads that score high on a
standard induction test, most of the repeat's advantage goes away, and the
prompts without a repeat barely move (the second view of the chart above). I
picked that layer range after seeing the list of heads, though, so I'd treat
this as a lead.

## more mentions don't make a name less likely

This is the old note I got most wrong. I'd written that the more often a name
is mentioned, the less likely the model is to pick it. To test that directly I
added a sentence before the story that mentions one of the names ("Earlier,
Barbara laughed and everyone smiled"). In GPT-2 one extra mention lowers most
names a bit, a second one doesn't lower them further, and an extra mention of
Warren makes him more likely. In Neo every extra mention makes the name more
likely.

[[demo:ioi-repetition]]

I think the circuit explains part of why it's mixed. When I patch GPT-2's
duplicate-token heads, early heads that attend from a repeated name back to its
first mention, they seem to push a repeated name down, so something else is
probably pushing it back up. That
patch also touches the inserted mention itself, and I haven't run the cleaner
version yet.

## do the shortcuts take turns?

My starting picture had the shortcuts taking over from each other. If that
were right, I'd expect a cue like frequency to matter more for some roles than
others, and it does: it's biggest, or tied for biggest, for the final subject
in both models. But I'd expect the same from a smoother picture, where every
cue is always on and they just add up with different weights, and I don't have
a test to tell the two apart. My guess is the smoother one, with the syntax usually
loud enough to drown out the rest.

## putting it together

[[demo:ioi-circuit]]

| old note | what I think now |
|---|---|
| common names win | barely, because late heads cancel a real preference |
| subject as its own object | not retested; with four names the final subject is the least likely pick |
| Neo is much better with four names | better, by less than seven names suggested |
| picks the nearest name | mostly role: the earlier object beats the earlier subject |
| fits a repeated pattern | yes in GPT-2, probably through induction heads |
| more mentions, less likely | no: mixed in GPT-2, the opposite in Neo |

So, back to the question from the [original post](#/blog/gpt2-ioi): is the
circuit doing IOI, or running a routine? Partly a routine, I'd say. It held up
against the nudge I expected to break it (rare names), but with four names
GPT-2 leans on role and, it seems, repeated phrases, which have nothing to do
with who is missing a partner. I corrected my old reads with cheap behavioral tests on
many names, and only then used the circuit to locate some of the effects that survived.

## limitations

The causal results are for GPT-2 small only, and Neo has none yet. Every
frequency count is a proxy for GPT-2, since it wasn't trained on the Pile. The
names are single tokens seen at least about 1,000 times in the Pile, so truly
rare names aren't tested. I only checked the frequency and order heads on
held-out names. The four-name, phrase and repetition circuit results come from
one run each, every four-name test uses a single template, and one of the three
order heads failed one of my checks.

My first name list also had a bad filter for names that are ordinary words (it
dropped Ethan because of "ethanol" and let in January and York), and with it
the frequency preference didn't show up in the Pile counts. I fixed the filter after seeing
that, so I'd read the two-name frequency results with some caution,
although a later four-name run on the fixed list found the preference again.

## next steps

Next I'd like to make the perturbation search automatic, so that instead of
hand-designing the nudge you search for the input that breaks the circuit,
starting with the four-name template, where the margin is already small.
