---
articleId: "pause-resume-trading-automation"
slug: "pause-resume-trading-automation"
title: "What Should Pause and Resume Do in Trading Automation?"
summary: "Define what a trading workflow may do while paused, what stays active at the broker, and what to verify before resuming."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Operational Controls", "Restart Recovery", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-22"
status: "published"
thumbnail: "/assets/img/paraskeva/recovery.webp"
---

An operator pauses a trading workflow during an investigation. One instruction is queued, one order is already working at the broker, and an earlier position has a broker-held stop. The dashboard changes to “Paused.” A minute later, the working order fills. Was the pause successful? The answer depends on what the operator was told the command would do.

Define the pause policy before choosing how to implement the button. The scope should say when new broker requests are blocked, which existing actions can continue, and what an operator must verify before resuming.

## Give the pause command a precise scope

Consider a hypothetical policy for one workflow. Pause blocks workers from claiming new entry instructions for submission, holds queued instructions for review, and keeps account monitoring active. Work already claimed may still reach the broker. It leaves existing orders and broker-held protection in place. An operator who wants to cancel working orders needs a separately authorized action with its own confirmation.

| State when pause takes effect | Expected behavior in this example |
| --- | --- |
| An entry instruction is waiting locally | Hold it. Show that no submission has started. |
| An entry submission has started, and the outcome is unknown | Reconcile it. Keep it visible as unresolved until there is enough evidence. |
| An entry order is working at the broker | Continue monitoring it. A fill while paused is recorded and surfaced to the operator. |
| A broker-held stop is already attached to a position | Leave it in place. Continue observing whether it remains active. |

The submission gate and the pause command need a shared state boundary. If a worker has already claimed an instruction for submission when the pause takes effect, count it as in flight until the system can prove where it ended up. An operator should be able to see both facts at once, such as **“New entries paused · 1 submission unresolved.”** If your policy also requests cancellations, track each outcome separately. A fill can race a cancellation request, as shown in the [order cancellation acceptance test](/articles/order-fill-during-cancellation/).

## Identify what keeps running

For every protection rule, ask where it runs and which process needs to stay available. MetaTrader 5, for example, documents that its built-in Trailing Stop runs in the terminal while the Stop Loss it already set can still trigger with the terminal off. A test that pauses a workflow and a test that shuts down the terminal exercise different dependencies. [MetaTrader 5 order and trailing stop documentation](https://www.metatrader5.com/en/terminal/help/trading/general_concept).

In the example policy, monitoring continues during pause. Any automated management action that can modify a live position needs a separate decision. If the customer wants one class of updates to continue, specify its permitted scope and show it in the operator view. Account ownership matters here, especially if two workflows can address the same broker position. See the [guide to sharing a broker account](/articles/can-trading-workflows-share-one-broker-account/).

## Test the handoff back to automation

Ask for a demo with one queued instruction, one submission whose acknowledgment is delayed, and one working order. Apply pause. Restart the worker and verify that the pause still holds. Let the simulated broker report a fill on the working order and confirm that the operator can see it without a new entry being submitted.

Then test resume with broker records temporarily unavailable. In this policy, the affected workflow stays paused until it can reconcile outstanding submissions and current positions. Once records are available, verify that the workflow refreshes its state and revalidates held instructions under current rules. An expired instruction or one requiring operator approval must stay ineligible. The demo passes when the journal explains what the automation held, what the broker did, and why each instruction became eligible or stayed on hold.

Mitko Mitrov helps develop Paraskeva, a working trading automation platform, with the project team. Its public architecture describes isolated workflows, centralized supervision, persistent state, and reconciliation with the execution provider. Message and execution integrations are scoped for each engagement, with MetaTrader 5 as the existing execution proof of concept. The pause policy above is a design example for scoping a workflow. For a [personalized Paraskeva demo](/paraskeva/), bring one action that must stop during a pause and one that must keep running.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical reference. The scenario is hypothetical.*
