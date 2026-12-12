---
articleId: "order-fill-during-cancellation"
slug: "order-fill-during-cancellation"
title: "When an Order Fills During Cancellation: A Trading Automation Acceptance Test"
summary: "A practical acceptance test for trading automation that receives a partial fill while an order cancellation is pending, with checks for broker evidence, recovery and operator handoff."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Order Lifecycle", "Reconciliation", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-12"
status: "published"
thumbnail: "/assets/img/paraskeva/custom-rules.webp"
---

A workflow receives an instruction to cancel a working order for 10 units. The execution provider acknowledges the request. While it is processing the cancellation, 4 units fill. The provider then confirms cancellation of the remainder. What should the dashboard show, and what should the workflow do with the 4 executed units?

That hypothetical sequence makes a useful acceptance test for trading automation. It forces you to specify what the provider must confirm, what the software must remember and who decides what happens after a fill.

## Keep the cancellation and execution facts separate

In the [FIX Trading Community’s order state examples](https://www.fixtrading.org/wp-content/uploads/download-manager-files/FIX-Latest-as-of-EP284-Order-State-Changes.pdf#page=13), fills can arrive while a cancellation is pending. A canceled order can still have a nonzero cumulative fill quantity. Review the equivalent behavior for your own execution provider because the status names and available evidence can differ.

In the example below, “working quantity” means the quantity still available to execute on the original order. During the pending stage, the figures are the latest confirmed view and may change as more events arrive.

| Evidence received | Latest confirmed fill | Working quantity | What the workflow should record |
| --- | --- | --- | --- |
| Provider reports cancellation pending | 0 | 10 | Cancellation is in progress |
| Provider reports a fill for 4 units | 4 | 6 | Record the fill and keep cancellation pending |
| Provider confirms cancellation of the remainder | 4 | 0 | Close the working order and retain the fill |

A dashboard summary such as **“Canceled remainder · 4 of 10 filled”** preserves both facts. The fill quantity belongs to the order. If a subsequent rule depends on the current account position, check the position separately in the context of that account.

## Decide what counts as evidence before building the adapter

Start by asking how the integration can link the original order to any fills and to the cancellation request when the provider gives that request its own identifier. Confirm which identifiers and history queries are available for the target account, how far back history goes, and how the provider signals an unavailable response. For example, the MetaTrader 5 Python documentation describes [looking up a historical order by ticket](https://www.mql5.com/en/docs/python_metatrader5/mt5historyordersget_py) and [looking up the deals associated with that order ticket](https://www.mql5.com/en/docs/python_metatrader5/mt5historydealsget_py). Confirm what the target integration can observe in its test environment.

If the order disappears from the active list after a disconnect, several outcomes are still possible. It might have filled, been canceled or expired. Use the provider’s history to establish the terminal state and executed quantity. If history is missing or contradictory, show the order as unresolved, keep the last confirmed fill visible and pause any follow-up whose decision depends on that outcome.

Agree separately on the action for an already executed quantity. For example, a customer might require an alert and operator review after any fill during cancellation. The adapter should supply the evidence for that decision. The customer’s workflow specification should define when the alert fires and who owns the review.

## Use four cases to accept the workflow

1. **No fill.** Confirm cancellation and zero executed units in the provider’s records.
2. **Partial fill.** Confirm that 4 units executed and the remaining 6 were canceled. Deliver the same fill report twice and verify the recorded total stays at 4. Use the provider’s execution identifier or its documented cumulative totals to recognize repeated evidence.
3. **Full fill before cancellation takes effect.** Confirm the provider reports all 10 units executed. If the cancellation is rejected as too late, verify the operator sees the filled order and the cancellation outcome.
4. **Disconnect before confirmation.** Restart with the cancellation unresolved. Run the case once with complete history available and once with history unavailable. Expect reconciliation in the first case and a visible hold on dependent actions in the second.

Use a provider test environment where it can reproduce these event sequences. Use explicit test fixtures for cases it cannot reliably reproduce, and record which behaviors still need provider validation. For every case, inspect the journal and the operator view. Both should make it possible to explain what was requested, what executed and what remains unresolved.

## How this applies to Paraskeva

[Paraskeva](/paraskeva/) is a working trading automation platform that Mitko Mitrov helps develop with the project team. Its public overview illustrates fills during cancellation and describes persistent state, provider reconciliation and configurable workflow rules. MetaTrader 5 is the existing proof-of-concept execution integration. Message and execution integrations are scoped for each engagement. The example and test cases above are a design exercise for evaluating a workflow.

For the broader choice of where the automation should run, see the [Expert Advisor and Paraskeva architecture comparison](/articles/expert-advisor-vs-paraskeva/). If you’re scoping a workflow, bring one cancellation sequence and its expected operator response to a [personalized Paraskeva demo](/paraskeva/).

*Editorial note. This engineering guide was prepared with AI assistance using public project documentation and the linked technical references. The scenario uses hypothetical figures.*
