---
title: Revisiting GPT-2's indirect object identification circuit
date: 2026-12-05
summary: A follow-up to my 2022 notes on GPT-2's indirect object identification (IOI) circuit: name frequency barely changes accuracy, and with four names GPT-2 is right 37% of the time (chance 25%).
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
avoiding a name it had seen more often. In December 2026 I went back on my own
to test those notes properly, and this is what came out.

## approach

I wrote the predictions down before most rounds of runs (and before the
four-name runs I reran the 2022 prompt and got the old numbers back). I used
1,168 first names that are one token each, with three measures of how common a
name is (Pile counts, counts of "<Name> said", US birth records), and I ran the
main causal tests on GPT-2 small, picking the frequency and word-order heads on
half the names and testing them on the other half. To be honest, the first pre-registered test (on 1,090 names, before the fix
below) was null, although a secondary test against birth records was
positive. I
traced it to my filter for names that are also ordinary words (it dropped Ethan
because of "ethanol" and let in January and York), and after the fix the
frequency effect is there in both models. Since the fix came after I'd seen
the data, the two-name numbers have to be called exploratory, but a second
pre-registered test on four-name prompts, using the same fixed name list, found
the effect again.

Most numbers below are logit differences, the gap between the model's raw scores for
two names. A gap of 4 makes the right name about 50 times more likely.

| old note | held? | what I found | evidence |
|---|---|---|---|
| common names win | barely | 97 to 98% right in every frequency fifth; +0.2 to +0.5 per 10× frequency vs a gap of about 4 | exploratory, then pre-registered (four names) |
| subject as its own object | not retested | with four names the final subject is the least likely name | pre-registered run |
| Neo is much better with four names | less than I thought | top guess right: 60% vs 23% on 2022's seven names (60% vs 25% rerun), 43% vs 37% on 1,168 names; random among four is 25% | pre-registered |
| picks the nearest name | mostly no | mostly role: the earlier object beats the earlier subject even when the subject is nearer | exploratory |
| fits a repeated pattern | yes, in GPT-2 | induction heads | exploratory |
| more mentions, less likely | no | mixed in GPT-2, the opposite in Neo | exploratory |

[[demo:ioi-perturb]]

## name frequency and word order

How common a name is matters more than the accuracy makes it look. If I swap
the names for role nouns ("the doctor and the nurse"), GPT-2 still scores
common names higher, by about 1.6 per 10× Pile count, with no names in the
prompt at all. I haven't found where that comes from (the prediction-head
bias is one candidate, since
[Kobayashi et al. 2023](https://arxiv.org/abs/2305.18294) found it reflects
word frequency). What I did find is a set of nine late heads that
cancel most of it, mostly by copying rare names harder. Six of them are name
movers or backups in Wang et al.'s circuit (the heads that copy the answer to
the output). When I resample-ablate them on the held-out names, the frequency
effect gets two to seven times bigger, depending on the count, and four other
heads push the other way. So I'd call it a tug of war, with these heads
cancelling most of a preference GPT-2 already has.

The same part of the network also handles word order. GPT-2 is better when the
right name comes second (a gap of 4.29 vs 3.47), and three late heads (9.6,
9.9, 9.8) attend more to it there. When I copy those heads' outputs from one
order into the other, the whole order gap closes and a bit more (128%), while
two negative heads, one of them the copy-suppression head 10.7 from
[McDougall et al. 2023](https://arxiv.org/abs/2310.04625), push back. Two of
the three order heads also cancel frequency, but 9.9 is one of the four that
push toward common names. Both results held on the held-out names. I don't
know yet where the preference for the later name starts.

[![GPT-2 small two-name circuit: where frequency and order enter](/ioi-circuit-two-names.png)](/ioi-circuit-two-names.png)

*Two names, GPT-2 small. Solid arrows are confirmed on held-out names, dashed ones are exploratory or attribution only, dotted ones are untested, and grey is the published circuit. Click a figure to open it full size.*

## four names

The prompt is "When Warren, Tony, Perry, and Barbara were at the garden, Perry
was with Warren, and Tony was with", and the answer is Barbara. Perry is the
subject of the earlier clause, Warren is its object, and Tony is the final
subject. On this one GPT-2 says Warren.

My take is that four names leave much less signal for the right answer, so
the old rules get to decide more often. With two names the right name is about
4 ahead. With four, it's only 0.51 above the average of the other three in
GPT-2, and on average the earlier object is ahead of it. (These are averages
over 168,192 prompts per model, and the four-name prompt is also a different
task, so some of the drop may be the template.)

| what changes | GPT-2 small | GPT-Neo-125M | evidence |
|---|---|---|---|
| right name highest of the four | 37% | 44% | pre-registered |
| earlier object highest | 41% | 33% | pre-registered |
| earlier object minus earlier subject | +1.09 | +0.73 | pre-registered |
| same, no repeated phrase, object nearer / subject nearer | +0.94 / +0.44 | +0.39 / +1.28 | exploratory |
| repeat the phrase before the earlier object ("sat next to ... sat next to") | +0.18 to +0.51 | +0.07 to +0.23 | exploratory |
| one extra mention of the right name earlier on | −0.33 | +0.53 | exploratory |

The object beating the subject is what I used to call proximity, but I'd now
say it's mostly role. The prompt above already repeats "was with", so I also
ran it with "sat next to" and with the clause flipped ("next to Warren sat
Perry"), so that the subject is the nearer name. Nearness seems to matter some
in GPT-2, but the object wins in every version in both models. I can't tell
yet whether the subject goes down or the object goes up.

The repeated phrase seems to be induction heads, at least in GPT-2. These are
heads that, having seen [A][B], attend to [B] at a later [A] and predict it
([Olsson et al. 2022](https://arxiv.org/abs/2209.11895)). With the phrase
repeated, Wang et al.'s induction heads 5.5 and 5.8 look from the last word to
the earlier object, and they do it much less without the repeat. When I ablate the layer 5 to 7 heads that score high on a
standard induction test, most of the phrase advantage goes away and prompts
without a repeat barely move. I chose that layer range after seeing the list,
though, so I'd treat it as exploratory.

Repetition is the one I got most wrong. In GPT-2 one extra mention lowers most
names a bit, a second one doesn't lower them more, and an extra
mention of the earlier object makes it more likely. In Neo every extra mention
makes the name more likely. When I patch GPT-2's duplicate-token
heads (early heads that attend from a repeated name back to its first
mention), they seem to lower a repeated name by 0.8 to 1.7, so something else
is probably raising it again. That patch also covers the inserted mention
itself, and I haven't run the cleaner version yet.

[![GPT-2 small four-name picture: induction, duplicate-token and negative heads](/ioi-circuit-four-names.png)](/ioi-circuit-four-names.png)

[![The main effects: frequency ablations, order attention, four-name roles, role and phrase, repetition](/ioi-effects.png)](/ioi-effects.png)

*In the four-name figures W is the right name (Barbara), X the earlier subject (Perry), Y the earlier object (Warren) and Z the final subject (Tony). The "9 counter heads" cancel the frequency preference and the "4 pro heads" push the other way. A and B are confirmed on held-out names, C is pre-registered, and D to F are exploratory.*

Do the rules switch on and off, or do they all run at once? I wrote a test
down in advance: if the frequency effect changes size with a name's role, call
it a switch. It does (it's biggest, or tied for biggest, for the final subject in
both models), so by
my own rule it counts as a switch. To be fair to the data, though, graded
interaction would pass that test too, and I don't have one that tells them
apart. My guess is that it's closer to everything running at once, with the
syntax usually strong enough to drown out the rest.

## limitations

The causal results are for GPT-2 small only, where every frequency count is a
proxy (GPT-2 wasn't trained on the Pile), and Neo has no causal
result yet. The names are single tokens seen at least about 1,000 times in the
Pile, so truly rare names aren't tested. One of the three order heads (9.8)
failed one of my checks, and each four-name test uses a single template.

## next steps

So, back to the question from the [original post](#/blog/gpt2-ioi): is the
circuit doing IOI, or running a routine? Partly a routine, I'd say. It held up
against the nudge I expected to break it (less common names), but with four
names GPT-2 leans on role and, in an exploratory test, on repeated phrases,
which have nothing to do with who is missing a partner. The 2022 reads I got
wrong (frequency, the nearest name, repetition) were corrected by better
behavioral tests on more names, and then I used the circuit to locate some of
the effects that held up: frequency and word order on held-out names, and the
repeated phrase in an exploratory run. That's the order I'd want to keep: cheap behavioral
tests first, to know what's worth explaining, then circuits. Next I'd like to
make the perturbation search automatic, so that instead of hand-designing the
nudge you search for the input that breaks the circuit, starting with the
four-name template, where the margin is already small.
