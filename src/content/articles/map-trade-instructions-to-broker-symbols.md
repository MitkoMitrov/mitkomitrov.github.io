---
articleId: "map-trade-instructions-to-broker-symbols"
slug: "map-trade-instructions-to-broker-symbols"
title: "How to Map Trading Instructions to the Right Broker Symbol"
summary: "Define how trading automation resolves instrument aliases to broker symbols, verifies contract details, and keeps open work tied to the original instrument."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Broker Integration", "Instrument Mapping", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-30"
status: "published"
thumbnail: "/assets/img/paraskeva/overview.webp"
---

A message arrives with a shorthand instrument label that everyone on the team recognizes. The broker lists two similar symbols. Both return quotes, but they represent different contracts. The automation can parse the message correctly, submit a valid request, and still act on the wrong instrument.

Treat symbol mapping as an acceptance criterion when scoping an integration. For each supported label, establish what the sender means, which exact instrument the target account exposes, and what the software should do when that match can no longer be verified.

## Check the contract behind the label

Consider a hypothetical source that sends `INDEX-DEMO`. A demo account exposes `IDX-STD-DEMO` and `IDX-MICRO-DEMO`. Both refer to the same fictional index, with different contract sizes. The workflow owner approves only the micro contract for that label. If the broker later hides the micro symbol, the standard contract is still an incorrect match. Fuzzy matching can help an operator search the catalogue during setup. The execution path should require an approved mapping.

A mapping record can contain the source and label, target provider and account context, exact provider symbol or instrument ID, and the product attributes the customer expects. Verify the product type, contract size, and expiry where relevant. Check the price increment and volume step before building a request. For example, MetaTrader 5 exposes contract size, tick size, volume step, and symbol expiration as separate properties. Its Python API provides a lookup by exact symbol name. The returned details are evidence to compare with the approved mapping. [MetaTrader 5 symbol properties](https://www.mql5.com/en/docs/constants/environment_state/marketinfoconstants) · [MT5 Python symbol lookup](https://www.mql5.com/en/docs/python_metatrader5/mt5symbolinfo_py).

## Keep existing orders tied to their original instrument

Suppose a source uses one alias for new instructions on a product with dated futures contracts. The approved mapping changes on a specified date from one contract to the next. A pending order from before that date still refers to the original contract. A follow-up that targets that order should use its recorded account, broker order reference, and original instrument, verified against broker state. Resolving the alias again would point at the new contract. CME Group explains a contract roll as offsetting the existing position and establishing one in a later contract. Updating a local mapping by itself leaves the existing broker order where it is. [CME Group on futures expiration and contract roll](https://www.cmegroup.com/education/courses/introduction-to-futures/understanding-futures-expiration-contract-roll).

Agree on when a new instruction acquires its mapping and how to handle queued instructions at the changeover. In a hypothetical policy, an instruction explicitly naming the older contract goes to review if that contract is unavailable. An alias-only instruction received before the change but still queued is held until its intended contract is confirmed. An instruction received afterward uses the new approved mapping. The journal should explain which mapping was used and which evidence justified it.

## Test wrong matches as deliberately as right ones

Start with the target broker's permitted test environment. Use these cases with a fixture or an approved demo account.

- **Two similar names.** Keep both symbols visible. Verify that only the approved instrument can receive a request and that its contract attributes match.
- **Catalogue changes.** Remove the approved symbol or change its reported contract size. Verify that the workflow holds the instruction and reports the discrepancy.
- **Alias changes with work open.** Switch the approved mapping for new instructions, then send a follow-up for a previously recorded order. Verify that it resolves to the original instrument and that an unknown order reference goes to review.

The [broker integration guide](/articles/scope-trading-automation-broker-integration/) covers order size, fill, and expiry checks after the target instrument is known. The [guide to changing rules on open workflows](/articles/version-trading-rules-open-workflows/) covers how to test a configuration change across a restart.

Mitko Mitrov helps develop Paraskeva, a working trading automation platform, with the project team. Its public architecture describes structured message intake, configurable rules, and a separate execution adapter. MetaTrader 5 is the existing proof-of-concept execution integration. The mapping policy above is an example to scope for an engagement. For a [personalized Paraskeva demo](/paraskeva/), bring a sanitized source label, the intended contract details, and one similar broker symbol that the workflow must reject.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical references. The workflow and instrument labels are hypothetical.*
