---
articleId: "edited-trade-instructions-automation"
slug: "edited-trade-instructions-automation"
title: "How Trading Automation Should Handle Edited and Deleted Instructions"
summary: "Scope message edits and deletions before automating trade instructions, with a revision model and a demo test for corrections that arrive around broker submission."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Message Integrations", "Execution Rules", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-18"
status: "published"
thumbnail: "/assets/img/paraskeva/custom-rules.webp"
---

An operator posts an instruction, spots a mistake and edits the message. A person reading the channel sees the corrected text. The automation may already have queued the original instruction or sent it to the broker. How the system handles the edit depends on which step it reached and what the customer has authorized the workflow to do.

The first scoping question is whether an edit is allowed to change an executable instruction at all. Some teams can require a separate correction that references the original. Others need edits because that is how their operators already work. Either approach needs a clear definition of what happens once execution has started.

## Give the message and the revision separate identities

A message identifier tells the integration which instruction changed. An event identifier can tell it whether it has already handled a particular delivery. A revision identifier or reliable ordering signal tells it which version should be eligible for processing. Keeping these separate lets you accept a legitimate correction while ignoring a repeated delivery.

Providers expose different evidence. Slack, for example, documents separate edit and deletion events. Its edit event identifies the original message within the channel and can also fire on automatic language metadata changes. Its deletion event points to the removed message, which subsequently disappears from history results. The adapter therefore needs to compare the normalized instruction fields before treating an update as a new decision. Verify what your own source exposes, including what can be recovered after a disconnection. [Slack edit events](https://docs.slack.dev/reference/events/message/message_changed/) · [Slack deletion events](https://docs.slack.dev/reference/events/message/message_deleted/) · [Slack event identifiers](https://docs.slack.dev/apis/events-api/).

For a customer who permits edits, check that the editor has permission to change the instruction and retain the revision evidence allowed by the customer’s data policy. A decision record can include the source reference, revision marker, approved normalized fields and a reason. If you cannot reliably establish which version is current, send the instruction to review. If deletions carry no agreed business meaning, define a separate withdrawal command. A missing message in history is insufficient evidence for a broker cancellation.

## Draw the line at broker submission

Consider a hypothetical instruction for four units that is corrected to two. The table shows one possible customer policy. The units exist only to make the expected behavior observable in a test environment.

| Evidence when the edit is processed | Example behavior |
| --- | --- |
| The original version is queued and has never been claimed for submission | Supersede it, validate the two-unit revision and make only that revision eligible. |
| The original version has been claimed for submission and its outcome is uncertain | Hold the correction and reconcile the original request with the broker. |
| The broker confirms a working order or a fill from the original version | Keep the original action linked to its input revision. Apply the configured correction policy or route the case to an operator. |

The boundary has to work even when an edit and a worker compete for the same queued instruction. Make superseding the queued version and claiming it for submission mutually exclusive state transitions. If the edit wins, the old version cannot be claimed. If the worker wins, the correction waits for evidence about the original request. An edit that calls for changing a confirmed broker order needs its own validated action and result. See the [order cancellation acceptance test](/articles/order-fill-during-cancellation/) for a case where provider state changes while that action is in flight.

## Ask for the same edit at two different moments

In a scoped demo, deliver the correction before the submission claim, then repeat the test with a simulated broker acknowledgment delayed until after the edit. Repeat the correction event and deliver an older version after the new one. The team should be able to show which revision was eligible, which one was submitted, if any, and why the system ignored or held the remaining events. Test deletion separately using the precise withdrawal behavior the customer agreed to. If the provider cannot reproduce a case on demand, label it as a fixture and record what still needs provider validation.

[Paraskeva](/paraskeva/) is a working trading automation platform that Mitko Mitrov helps develop with the project team. Its public architecture separates message intake, customer-specific policies and execution. MetaTrader 5 is an existing proof-of-concept execution integration. The edit and deletion rules above are examples to scope for an engagement. The [guide to replaying late instructions](/articles/replay-late-instructions-trading-automation/) explains how to preserve the event timing in a test. For a [personalized Paraskeva demo](/paraskeva/), bring a sanitized original message, a correction, and the expected result if execution has already started.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical references. The examples are hypothetical.*
