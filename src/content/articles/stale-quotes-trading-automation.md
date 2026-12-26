---
articleId: "stale-quotes-trading-automation"
slug: "stale-quotes-trading-automation"
title: "How to Handle Stale Quotes in Trading Automation"
summary: "Define quote freshness at decision and submission time, then test cached ticks, delayed updates, and feed recovery before enabling an automated workflow."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Market Data", "Execution Rules", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-26"
status: "published"
thumbnail: "/assets/img/paraskeva/custom-rules.webp"
---

An instruction arrives on time. The automation asks its provider for the latest quote, gets a successful response, and uses it to evaluate a rule. The returned price is four seconds old. If the workflow treats a successful request as evidence of a fresh price, it can act on market data the customer would have rejected.

Make quote freshness part of the workflow specification. Decide which price fields the rule needs, how old those observations may be at the point of use, and what should happen when trustworthy data is unavailable.

## Keep the quote's timestamp when reading it

Log when the provider says the data was updated and when the automation received it. Use the provider timestamp, with a documented clock basis and skew tolerance, to evaluate the age of the market observation. Use the local receipt time for diagnosing delivery delays and time spent in the workflow. A polling loop that sees the same cached tick every second should preserve its original timestamp on every read.

For example, MetaTrader 5's Python API documents `symbol_info_tick` as returning the last tick for an instrument. Its tick structure carries a millisecond timestamp, bid, ask, last traded price, and flags identifying what changed. A tick can carry a previous ask when only the bid changed. If the requirement is about when a particular field last changed, verify that the integration can obtain the relevant update history. The latest tick alone may not tell you when each field changed. [MT5 Python tick lookup](https://www.mql5.com/en/docs/python_metatrader5/mt5symbolinfotick_py) · [MT5 tick structure](https://www.mql5.com/en/docs/constants/structures/mqltick).

## Check freshness when the price is used

Suppose a hypothetical workflow allows an entry request only if the quote snapshot is at most two seconds old. At 12:00:04.000, the lookup returns the last quote, stamped 12:00:00.000. The workflow evaluates the rule at 12:00:04.200. The quote is 4.2 seconds old, so the request is held. If a fresh quote arrives, re-evaluate the rule with the new data and check that the held instruction is still eligible.

Check the age again immediately before submission if the request can wait after evaluation. An observation that was fresh when a decision was made can age out in a queue or while awaiting approval. The submission check enforces what evidence the automation used at dispatch. Execution price and outcome remain separate observations from the provider.

| Test input | Expected behavior under the example policy |
| --- | --- |
| The provider replies successfully with the same old tick | Hold the request and report the timestamp that made it ineligible. |
| A usable quote arrives after the hold | Re-evaluate both the price condition and the instruction's eligibility before dispatch. |
| A quote was fresh at evaluation and becomes stale before dispatch | Block submission until the rule can be re-evaluated against usable data. |
| The provider timestamp is missing or too far ahead of the local clock | Flag the timestamp problem and hold the quote-dependent request. |

## Agree on what an operator should see

A stale quote and a disconnected feed are different observations. Report connection health separately from the last valid quote for the relevant instrument. The same workflow can be connected and still lack a usable price. Give operators the instrument, price field, quote timestamp, evaluation time, configured limit, and reason for the hold. Use the same fields in the demo so the team can tell whether a hold came from market evidence or an unrelated workflow rule.

Bring a delayed quote and a recovery update to the acceptance test. If previously held instructions have their own age limit, test a recovery update that arrives after one expires. The [historical replay guide](/articles/replay-late-instructions-trading-automation/) explains how to preserve instruction timing. The [broker integration guide](/articles/scope-trading-automation-broker-integration/) covers checking provider capabilities using representative requests.

Mitko Mitrov helps develop Paraskeva, a working trading automation platform, with the project team. Its public overview describes configurable execution rules and integrations for message intake and execution. MetaTrader 5 is the existing execution proof of concept. The quote policy above is a design example for an engagement. For a [personalized Paraskeva demo](/paraskeva/), bring one rule that depends on a price observation and define what the workflow should do when that observation is too old.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical references. The example and its thresholds are hypothetical.*
