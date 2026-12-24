---
articleId: "shadow-testing-trading-automation"
slug: "shadow-testing-trading-automation"
title: "How to Shadow-Test Trading Automation Without Placing Orders"
summary: "Use a read-only shadow run to compare trading workflow decisions on current inputs and identify what still needs broker-side testing."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Shadow Testing", "Execution Rules", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-24"
status: "published"
thumbnail: "/assets/img/paraskeva/historical-replay.webp"
---

A team has replayed a proposed workflow against historical instructions. Before giving it execution authority, the team wants to check how it interprets the messages arriving today and which decisions differ from the current process. A shadow run answers that question by giving the candidate a copy of approved inputs and recording the actions it would request.

Decide what the comparison should prove before turning it on. A shadow run can expose message formats missing from the test corpus, absent context, or decisions that arrive too late to be useful. Those findings help decide whether to proceed to broker-side testing with execution enabled in a demo environment.

## Prevent the candidate from reaching the execution path

Send approved messages and account observations to a separate worker. Give it its own state and wire its action output to a recorder. Keep that recorder out of any queue the live executor reads. The current workflow remains the only production path authorized to submit, amend, or cancel orders.

This extends the software pattern of copying real requests to a candidate and logging its responses for comparison. In trading automation, the candidate also needs a boundary that prevents writes to the execution provider. Give it read-only account access where the provider supports it, or supply the observations through a separate read-only feed. MetaTrader 5 documents investor access as read-only, which is one example of a provider-level control to verify on the target account. [AWS shadow testing documentation](https://docs.aws.amazon.com/sagemaker/latest/dg/shadow-tests.html) · [MetaTrader 5 account access documentation](https://www.metatrader5.com/en/terminal/help/startworking/authorization).

Test that boundary on startup and after a restart. For example, feed a fixture that produces a proposed cancellation and check that it lands in the recorder. Run the same fixture with the recorder unavailable. The worker should report its output failure and have no route that can submit the cancellation to the broker.

## Compare decisions against the same observations

For each comparable decision, record the input reference, the rule version, the account snapshot or event sequence used, the decision timestamp, and the reason for the proposed action. Capture the live decision when it is observable. If the current process is manual and there is no record of why an operator acted, mark that comparison as missing a baseline.

Suppose the current workflow allows an approved follow-up instruction through while its original order is still working. A proposed rule holds that follow-up until the original order reaches a final state. If both evaluated the same working-order snapshot, the different decision follows from the policy change. If only the candidate saw a later fill before evaluating the follow-up, the pair also reflects different broker evidence. Record it separately and retest with matched inputs.

Once the candidate would have taken a different execution action, downstream state can diverge. For example, a later instruction may refer to an order the live workflow created while the candidate would have held the original instruction. The candidate may observe that real order as account context. Mark any later comparison that depends on the order as conditional on the live workflow's state. Use a separate simulated scenario if the team needs to evaluate what would happen with no order in that state. [Historical replay and late instructions](/articles/replay-late-instructions-trading-automation/).

## Set the exit criteria before the run

List the differences that need a business decision, the differences that indicate a bug, and the cases with missing or mismatched evidence. Review examples in each group. An aggregate agreement rate can hide the one instruction class that matters to the workflow owner.

Advance to a provider demo when the candidate has handled the required comparable cases and the remaining questions are broker-side questions, such as how a request is acknowledged or how a partial fill appears in history. Write down which of those cases the demo must reproduce. [Broker integration acceptance criteria](/articles/scope-trading-automation-broker-integration/).

Mitko Mitrov helps develop Paraskeva, a working trading automation platform, with the project team. The public project overview describes configurable workflow rules, isolated state, and separate message and execution adapters. MetaTrader 5 is the existing execution proof of concept. The shadow setup above is a design option to scope for a particular workflow. For a [personalized Paraskeva demo](/paraskeva/), bring one decision you want to compare and the evidence that would make you comfortable moving it to a broker-side test.

*Editorial note. This guide was prepared with AI assistance from public project documentation and the linked technical references. The comparison is hypothetical.*
