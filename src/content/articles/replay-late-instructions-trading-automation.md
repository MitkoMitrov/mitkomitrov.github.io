---
articleId: "replay-late-instructions-trading-automation"
slug: "replay-late-instructions-trading-automation"
title: "How to Replay Late Instructions Before Changing Trading Automation Rules"
summary: "Use historical replay to test a late-instruction policy without losing delivery delays, changing the starting state, or mistaking a simulated decision for a broker outcome."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Historical Replay", "Late Events", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-16"
status: "published"
thumbnail: "/assets/img/paraskeva/historical-replay.webp"
---

A team wants to lower the maximum age at which an incoming trading instruction can proceed without manual review. The change looks like a single setting. But if the replay treats every instruction as available when the sender created it, the test removes the delivery delay that the rule is supposed to detect.

A useful replay preserves when the automation actually received each instruction, what information was available when it made the decision, and which rule version it applied. With those in place, a client can review exactly which instructions the change would have sent to an operator.

## Preserve the time at each decision point

Capture the sender's timestamp, the time your integration first durably received the instruction, and the time the rule evaluated it. These answer different questions. The difference between send and receipt measures apparent delivery delay. The difference between receipt and evaluation shows time spent inside your workflow. A freshness rule needs to say which of those delays count. For a general example of the distinction, see [Microsoft's streaming time-handling documentation](https://learn.microsoft.com/en-us/azure/stream-analytics/stream-analytics-time-handling).

Record the observed input sequence so the replay can distinguish events with identical timestamps and preserve out-of-order deliveries. If the live workflow buffers and reorders events before evaluation, replay the same buffering policy and clock inputs. Agree on how to handle missing or unreliable sender timestamps, including clock skew. For example, the customer can require manual review when the source timestamp is missing. Silently substituting the receipt time would make the instruction appear freshly created.

## Change one rule and compare the first decision

In a hypothetical test, an instruction is created at 09:00:00 UTC, received at 09:01:10, and evaluated at 09:01:12. The workflow defines age as the time from creation to evaluation. Instructions that exceed the configured limit go to review. Assume this instruction meets every other eligibility check.

| Replay run | Age at evaluation | Maximum allowed age | Expected decision |
| --- | --- | --- | --- |
| Existing configuration | 72 seconds | 90 seconds | Continue to the next eligibility or execution step |
| Proposed configuration | 72 seconds | 60 seconds | Route to manual review |

Start both runs from the same snapshot and feed them the same recorded external inputs. Use the recorded outcomes to check the baseline where evidence exists. Keep the execution target simulated. If the proposed rule sends an instruction to review, a fill recorded for the original run cannot be fed into the new run as if the proposed workflow had placed that order. Once the runs diverge, any later outcome that depends on a different action needs an explicit simulation rule or an unresolved label.

Log the input ID, the timestamps used, the active rule version and the reason for the decision. Compare the first unexpected difference before reviewing aggregate results. A final count of instructions sent to review can look right even if the software held the wrong ones.

## Turn the result into an acceptance decision

Add fixtures that exercise exactly 60 seconds and the smallest supported increment above it. Test a delayed delivery, a prompt delivery followed by a queue delay, and a missing sender timestamp. Have the workflow owner specify the expected decision for each case and the evidence the operator should see. If historical receipt times are unavailable, use a labeled synthetic delay fixture to test the rule and record the gap in historical coverage.

The handoff can be a short list of changed decisions with reasons, unresolved inputs, and the cases still to validate with the execution provider. For an example of a provider-side acceptance case, see [what happens when an order fills during cancellation](/articles/order-fill-during-cancellation/).

## Where Paraskeva fits

Paraskeva is a working trading automation platform that Mitko Mitrov helps develop with the project team. Its public overview describes configurable business rules and historical replay of recorded events and market data for supported workflows. MetaTrader 5 is the existing proof-of-concept execution integration. Message and execution integrations are scoped per engagement. The timestamps, rule thresholds and acceptance cases above are an illustrative design for evaluating a rule change. The [Expert Advisor and Paraskeva comparison](/articles/expert-advisor-vs-paraskeva/) explains how this kind of workflow replay fits alongside native strategy testing.

[Explore Paraskeva and request a personalized demo](/paraskeva/) with a sanitized example and the decisions you want to compare.

*Editorial note. This engineering guide was prepared with AI assistance using public project documentation and the linked technical reference. The timing example is hypothetical.*
