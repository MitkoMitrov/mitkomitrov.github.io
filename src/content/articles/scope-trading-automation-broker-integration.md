---
articleId: "scope-trading-automation-broker-integration"
slug: "scope-trading-automation-broker-integration"
title: "How to Scope a Broker Integration for Trading Automation"
summary: "Turn order size, partial fills and expiration requirements into an acceptance matrix before connecting a trading automation workflow to a new broker."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Broker Integration", "Order Lifecycle", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-20"
status: "published"
thumbnail: "/assets/img/paraskeva/overview.webp"
---

A broker connection can authenticate, show positions and accept a test order while still being unsuitable for a workflow. The deal-breaker may be a request for a quantity the broker cannot represent, an order that must fill completely or leave no fill, or a pending order that needs to expire even while the automation is offline. Those requirements are worth testing before estimating the integration.

The scoping unit is the combination of account, instrument, and action type. Ask the workflow owner for two examples for each important action. One should show the intended behavior. The other should show which changes would make the action unacceptable. That second example tells the engineer when to stop and surface a capability gap.

## Specify what the adapter must preserve

Consider a hypothetical workflow that uses immediate orders with a full-fill requirement and separately uses pending orders with an exact expiry. These are two distinct action types. Writing down what each must preserve prevents the integration from inventing defaults.

| Requirement | Evidence to collect | Example acceptance case |
| --- | --- | --- |
| Submit only an authorized quantity | Provider quantity unit, contract size, minimum, maximum, and increment for the mapped instrument | A request for 0.13 lots is off the permitted grid when valid sizes are 0.10, 0.15, 0.20, and so on. The adapter reports the mismatch and submits nothing under a policy that requires exact quantity. |
| Require a full fill for an immediate order | Fill policies available for the account, symbol, and execution mode | If the required full-fill policy is unavailable, the adapter reports the gap and submits nothing. A partial fill is a different outcome. |
| Expire a pending order at a specified time without relying on the automation | Provider-held expiry, supported validity modes, and the provider's clock and session rules | In a demo account, use a test order that stays unfilled and disconnect the automation before the agreed expiry. Afterward, use provider history to confirm the order expired there. |

MetaTrader 5 gives a concrete example of why these checks belong in a broker scope. Its symbol properties include quantity bounds, volume step, and allowed expiration modes. Its order documentation distinguishes Fill or Kill, which requires the specified volume to execute, from Immediate or Cancel, which allows a partial execution and cancels the balance. Available filling policies depend on the execution mode and symbol, and pending-order submissions have separate rules. [MT5 symbol properties](https://www.mql5.com/en/docs/constants/environment_state/marketinfoconstants) · [MT5 order properties](https://www.mql5.com/en/docs/constants/tradingconstants/orderproperties).

## Decide which fallbacks are acceptable

A capability gap can change the work substantially. If a customer permits rounding, the rule needs to specify the direction, the permitted difference, and how the system reports the original and submitted quantities. If the customer permits partial fills, the workflow needs an agreed response to both the executed quantity and any remainder. [The order cancellation acceptance test](/articles/order-fill-during-cancellation/) shows why the provider's final order state and executed quantity deserve separate checks.

A local timer can request cancellation at a deadline while connected. It depends on the automation being available, and the order can still fill while cancellation is in progress. If expiry during an outage is a hard requirement, a local timer cannot stand in for provider-held expiry. Put the outage condition in the acceptance criteria so that a successful connected demo cannot be mistaken for proof.

## Agree on evidence before calling the integration ready

For each action, capture the target account type, instrument mapping, required guarantees, approved fallbacks and the provider evidence you expect. Verify capability settings in the target environment, then use a provider demo account for representative requests. Where a demo cannot reproduce a case reliably, use a labeled fixture to validate the workflow logic and record the provider behavior still awaiting confirmation.

Ask for both a blocked request and a completed request. For the blocked case, inspect the reason and confirm that no order was submitted. For the completed case, inspect the provider result and verify that the journal corresponds to the request. MetaTrader 5 provides an `order_check` preflight for funds sufficiency, and the provider documents it separately from execution. [MT5 Python order check](https://www.mql5.com/en/docs/python_metatrader5/mt5ordercheck_py).

Paraskeva is a working trading automation platform developed by Mitko Mitrov in collaboration with the project team. Its public architecture treats message sources and execution providers as integration boundaries, with customer-specific rules configured for each implementation. MetaTrader 5 is an existing proof-of-concept execution integration. The requirements above are examples for scoping new integrations. The [Expert Advisor and Paraskeva comparison](/articles/expert-advisor-vs-paraskeva/) covers how these boundaries affect the choice of runtime.

For a [personalized Paraskeva demo](/paraskeva/), bring one required action, the target provider and account type, and one behavior the workflow must refuse. That is enough to start a practical scope discussion.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical references. The workflow and quantities are hypothetical.*
