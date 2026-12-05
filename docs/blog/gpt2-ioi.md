---
title: GPT-2, IOI, and the sphex problem
date: 2025-05-21
summary: A wasp can look like it understands what it's doing right up until you move one thing. I poked at GPT-2's indirect-object circuit the same way, to see whether it understood the task or just had a routine that usually works.
---

*Corrected December 2026: a bigger follow-up ([here](#/blog/gpt2-ioi-revisited)) found that some of the observations below were wrong, so I've fixed them in place and said what each one originally claimed.*

The digger wasp Sphex drags its prey to the burrow, leaves it on the
threshold, goes in to check the nest, then comes back and hauls it in. Move
the prey a few inches while it's inside, and it drags it back to the
threshold and checks the nest *again*. You can run this loop forty times. The
behavior looks like understanding until you nudge one thing, and then it's
obviously a routine. Hofstadter named the trait sphexishness, and the
question I find it raises is: how would you tell the difference in a neural
network?

I spent some time on that with Buck Shlegeris at Redwood Research, poking at
GPT-2's indirect object identification (IOI) circuit. IOI is the task in
"When John and Mary went to the store, John gave a drink to ___", where the
model should say Mary (John and Mary are also the names
[linguists reach for most](#/blog/diverse-names)). There's a celebrated paper that reverse-engineers the
exact circuit GPT-2 small uses for this
([Wang et al., "Interpretability in the Wild", 2022](https://arxiv.org/abs/2211.00593)):
specific attention heads that find the duplicated name, suppress it, and copy
the other one. It's a clean result and I think it's real. My question was the sphex one: does
that circuit understand IOI, or does it have a routine that usually works on
the sentences it was measured on?

## perturb it and watch

So I [perturbed the inputs](https://github.com/mariopenglee/GPT2IOInotebooks)
and watched what held, which is just behavioral analysis: vary the stimulus,
see when the behavior breaks. A few things fell out:

- **Name frequency matters less than I thought.** I originally wrote that
  name priors beat the syntax: swap in a rare name and the circuit wobbles,
  and common names win arguments they shouldn't. With two names that's wrong.
  Across 1,168 single-token names GPT-2 picks the right name 97 to 98% of the
  time, and that holds for the rarest fifth too. Common names do get a small
  edge (about +0.3 logits per 10× frequency), but the right name is ahead by
  about 4 logits, so the edge almost never decides it.
- **GPT-2 small will happily pick the subject as its own object** ("Josh went
  with Josh"), a thing the GPT-Neo models mostly learned to punish. So the
  "circuit" is partly a smaller model's tolerance for a degenerate answer. (I
  haven't retested this directly. In the follow-up's standard prompts GPT-2
  ranked the subject above the right name in only about 2% of two-name
  prompts, and with four names the final
  subject was the least likely name in both models, so this may only hold for
  the prompts I tried in 2022.)
- **Add entities and it degrades by falling back on heuristics, just not
  the ones I said.** With four names in play, GPT-Neo-125M's top guess is the
  right name 43% of the time and GPT-2's 37% over 1,168 names (picking one of
  the four at random gives 25%). That's a smaller gap than the 60% vs 23% I
  first saw with seven names in one fixed order, which still reproduces. I
  originally wrote that GPT-2 breaks toward proximity and repetition: grab the
  nearest plausible name, or the one it just saw. The repetition part also
  misquoted my own 2022 note, which said the more often a name is mentioned,
  the less likely it is to be picked. Neither rule held up as stated. The name
  GPT-2 picks instead is mostly the object of the earlier clause, and it beats
  that clause's subject even when the subject is nearer, so it's more role than
  proximity. An extra mention lowers most names a little in GPT-2 but raises
  the earlier object, and in GPT-Neo every extra mention raises the name, so
  repetition isn't a rule either. The one heuristic that did hold up in GPT-2
  is the repeated pattern, which runs through induction heads. It still looks
  a lot more like a routine than reasoning. (The two-name, role and repetition
  results are exploratory; details are in the follow-up.)

To be clear, none of this says the circuit paper is wrong (the circuit is
there). My read is that it implements something narrower than "identify the indirect
object", and you only see the gap by moving the prey.

## the layers you need

The way I think about it now is that interpretability has layers of
abstraction, and they map almost one-to-one onto how we study people.
Behavioral analysis is the psychology layer: treat the model as a black box,
vary inputs, characterize what it does. Circuit analysis is the cognitive
science layer: name the mechanism, the heads and the information flow.
Single-neuron work is the neuroscience layer: the wiring underneath.

[[demo:ioi-levels]]

My view is you need all three, and the cheap one comes first. Behavioral
analysis is fast and needs no internals, and it's the layer that tells you
*what to explain* before you spend weeks explaining it. Skip it and you risk
reverse-engineering a beautiful circuit for a behavior the model doesn't
robustly have. The expensive layers are still how you validate and
localize, they just work much better once the cheap one has told them what
to look for.

The open thread I'd like to pull on is making the perturbation search
automatic: instead of hand-designing the nudge that breaks a circuit, search
for it, the adversarial-example version of the sphex test. If a circuit
survives a hard search for its breaking input, that's a much stronger claim
to understanding than surviving the sentences someone happened to try, so
it's probably worth building.
