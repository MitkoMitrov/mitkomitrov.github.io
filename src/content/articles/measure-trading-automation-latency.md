---
articleId: "measure-trading-automation-latency"
slug: "measure-trading-automation-latency"
title: "How to Measure Latency in Trading Automation"
summary: "Measure the time from instruction receipt to broker acknowledgment, account for timeouts, and find which stage accounts for delays."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Observability", "Latency", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2027-01-01"
status: "published"
thumbnail: "/assets/img/paraskeva/overview.webp"
---

A workflow can reach the broker quickly once it sends a request, while the operator still waits several seconds for acknowledgment. That gap matters when deciding whether to change the message integration, tune a queue, or investigate the broker connection. Start by specifying which event begins the measurement and what the operator needs to see at the end.

## Measure receipt, decision, submission, and acknowledgment separately

For a workflow expected to submit a broker request automatically, measure from durable receipt of the instruction to the time the automation observes a correlated acknowledgment of acceptance. Durable receipt means the instruction has been recorded so it can be recovered after a restart. If delivery from the sender matters too, report it separately and verify what the sender’s timestamp represents.

| Interval | What it helps you investigate |
| --- | --- |
| Durable receipt to decision | Validation, rule evaluation, or a dependency the rule needed. |
| Decision to submission | Queue wait, dispatch scheduling, or a rate limit. |
| Submission to observed broker acknowledgment | The round trip through the execution adapter and provider. It can include transport, provider processing, and observation delay. |

A provider acknowledgment and a fill are distinct events. For example, the MetaTrader 5 documentation explains that a successful `OrderSend` call for a market-order request can precede execution, and directs developers to inspect the server response codes and trade events. Define which response or event counts as acceptance for the target provider. Measure time to fill separately if it is relevant. [MetaTrader 5 OrderSend documentation](https://www.mql5.com/en/docs/trading/ordersend).

Use one reference for the instruction and another for each broker submission attempt. Keep the original start time through retries, and link the observed broker response to the appropriate attempt. Use a monotonic clock for local durations measured within one clock domain. For timestamps recorded on different hosts, account for clock skew and label spans whose timing you cannot establish. [Python monotonic clock documentation](https://docs.python.org/3/library/time.html#time.monotonic).

## Keep timeouts visible in the result

Suppose a hypothetical acceptance fixture has ten instructions that should submit automatically. The test requires the automation to observe acceptance within two seconds of receipt. Eight are accepted within the deadline, one is accepted later, and one is still unresolved at the deadline. The result is **eight out of ten on time**. The unresolved request counts as a deadline miss. Its eventual broker outcome remains unknown until there is evidence to confirm it.

Define the measured group before collecting results. Count each qualifying instruction once, including ones that never reach submission. Report intentional holds and validation rejections separately, and surface instructions whose eligibility could not be determined. Wait until every instruction in the reporting window has had its full deadline before finalizing the result. A percentile computed only from successful acknowledgments can help diagnose speed. The on-time ratio answers a separate question about how reliably the workflow met the deadline. [Google SRE on service-level indicators](https://sre.google/workbook/implementing-slos/#what-to-measure-using-slis).

## Prove that the measurements identify the right delay

In a fixture, introduce a queue delay and verify that it appears between decision and submission. Then delay the provider response while leaving the queue idle. Confirm that the latter appears in the submission-to-acknowledgment interval. Finally, let a confirmation arrive after the deadline. Verify that the workflow records the confirmed outcome while preserving the deadline miss.

Those three tests give operators a way to check whether the measurements point to the right stage. They also let a client ask for a specific improvement, such as reducing time spent waiting to dispatch. For related timing and recovery cases, see the [guide to replaying late instructions](/articles/replay-late-instructions-trading-automation/) and the [pause and resume guide](/articles/pause-resume-trading-automation/).

Mitko Mitrov helps develop Paraskeva with the project team. Its public overview describes a working trading automation platform with configurable rules, separate message and execution integrations, and a persistent journal of action intent and confirmed outcomes. MetaTrader 5 is the existing execution proof of concept. The measurement and deadline above are examples to scope for an engagement. For a [personalized Paraskeva demo](/paraskeva/), bring one instruction and name the event you need to observe before you consider it handled.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical references. The fixture and deadline are hypothetical.*
