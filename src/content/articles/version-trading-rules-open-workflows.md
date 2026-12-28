---
articleId: "version-trading-rules-open-workflows"
slug: "version-trading-rules-open-workflows"
title: "How to Change Trading Automation Rules While Workflows Are Still Open"
summary: "Choose which rule version applies to open trading workflows, when to move them to a new policy, and how to test the change across a restart."
topic: "Trading Automation"
project: "paraskeva"
tags: ["Trading Automation", "Rule Versioning", "Workflow State", "Acceptance Testing"]
author: "Mitko Mitrov"
published: "2026-12-28"
status: "published"
thumbnail: "/assets/img/paraskeva/custom-rules.webp"
---

A team changes a trading automation rule so that a follow-up instruction requires operator approval before submission. Some workflows are already open under the earlier policy, and one is waiting for a broker response. Changing the default policy answers which rules a new workflow should use. The team still needs to decide what happens to the work already underway.

Set the cutover policy before deployment. Name the point where a workflow acquires its rule version, what happens to an instruction waiting locally, and what evidence is required before an open workflow can change versions. Make that choice visible to the operator who will handle the next exception.

## Keep the old and new rules identifiable

One option is to assign a version when each workflow is created and store it with the workflow's state. Keep the corresponding settings and behavior available as long as active workflows depend on them. An identifier that resolves to a configuration file overwritten in place offers little protection against silent changes. Microsoft's Durable Task documentation illustrates this pattern by associating an orchestration instance with a version when it starts. [Durable orchestration versioning](https://learn.microsoft.com/en-us/azure/durable-task/common/durable-orchestration-versioning).

Keeping existing workflows on their original version can make routine cutovers easier to explain and test. If the approval change is mandatory for existing workflows too, define when they can switch and what happens if they cannot. A separate hold on affected submissions can enforce that decision while previously sent requests are reconciled.

## Decide what changes at the cutover

In this hypothetical rollout, the earlier policy allows an eligible follow-up to proceed automatically. The new policy requires approval for the specific follow-up before submitting it. Write down the expected behavior for each state.

| Workflow state at cutover | Example decision |
| --- | --- |
| Workflow created after the new default takes effect | Start on the new rule version and require approval for the follow-up. |
| Existing workflow with a follow-up queued locally | If the new rule applies to this workflow, take the queued action out of dispatch and check it against the new policy. The operator should see it waiting for approval. |
| Existing workflow with a follow-up already sent and no confirmed result | Preserve the original decision and its version. Reconcile the outstanding request before changing the policy for subsequent actions. |

Treat the switch on an existing workflow as an explicit state transition. Coordinate the change with dispatch so a worker cannot pick up the old queued action while it is being reclassified. If a worker has already claimed the action and may have sent it, treat the result as unresolved until the broker evidence is available. Agree on which broker and local evidence must match, which pending decisions need to be made again, and who can authorize the change. Journal the old and new versions, the transition time, and the decision. Keep dispatch held if the workflow state cannot yet be mapped safely. This resembles general workflow migration, where active steps need valid mappings and a migration can fail if a mapping is missing. [Camunda process instance migration](https://docs.camunda.io/docs/components/concepts/process-instance-migration/).

## Test the cutover across a restart

Ask for three fixtures matching the table. Restart the worker after changing the default but before releasing any held action. Verify that the new workflow uses the new version and that an existing workflow either retains its original version or changes through the recorded transition. In the unresolved case, return the broker result after restart and verify that it is attributed to the original submission. The new approval rule should apply only to decisions within its agreed scope.

Also test switching the default back. A decision already made under the newer rule should keep its audit record, and an action already sent still needs reconciliation. Use [historical replay](/articles/replay-late-instructions-trading-automation/) to compare rule decisions and the [pause and resume guide](/articles/pause-resume-trading-automation/) to define the hold while a rollout is unresolved.

Mitko Mitrov helps develop Paraskeva, a working trading automation platform, with the project team. Its public architecture describes configurable business rules, persistent workflow state, and provider reconciliation. Message and execution integrations are scoped per engagement. MetaTrader 5 is the existing execution proof of concept. The cutover policies above are examples to agree on during implementation. For a [personalized Paraskeva demo](/paraskeva/), bring one proposed rule change and an example of work that could still be open when it goes live.

*Editorial note. This guide was prepared with AI assistance using public project documentation and the linked technical references. The rollout example is hypothetical.*
