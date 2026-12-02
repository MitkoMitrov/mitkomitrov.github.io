---
articleId: "retry-storms"
slug: "why-retries-can-make-a-failing-system-even-worse"
title: "Why retries can make a failing system even worse"
summary: "How retry storms amplify overload, and how idempotency, backoff, jitter, circuit breakers and retry budgets keep failures from spreading."
topic: "Reliability"
tags: ["Distributed Systems","Reliability","Retries","Architecture"]
author: "Mitko Mitrov"
published: "2026-12-02"
status: "published"
thumbnail: "/assets/img/articles/why-retries.webp"
originalUrl: "https://www.linkedin.com/pulse/why-retries-can-make-failing-system-even-worse-mitko-mitrov-tkqtf/"
---

<figure class="article-media">
  <img src="/assets/img/articles/why-retries.webp" alt="Why retries can make a failing system even worse" width="1279" height="720" decoding="async" />
</figure>

Retries sound like a reliability improvement. If a service doesn't respond, try again. But what happens when the service is slow because it's already overloaded?

## When one failure creates more work

Consider a hypothetical system where Service A forwards 100 independent requests to Service B.

Service B is experiencing performance problems. The requests take longer than Service A's timeout, so Service A considers them failed and retries each once.

But Service B may still be working on the original requests. Now it has received 200 attempts for 100 original operations. If the second batch arrives before the first finishes, both batches can compete for the same limited resources.

More work increases queueing and response times. Longer response times trigger more timeouts. A mechanism intended to recover from failures can become a **retry storm**.

<figure class="article-media">
  <video controls playsinline preload="none" width="1138" height="640" poster="/assets/img/articles/retry-storm.webp" aria-label="How retries amplify load on an overloaded service">
    <source src="/assets/video/articles/retry-storm.mp4" type="video/mp4" />
    <a href="/assets/video/articles/retry-storm.mp4">Download animation</a>
  </video>
</figure>

## A timeout doesn't mean the operation failed

A timeout tells Service A that it didn't receive a response in time. It doesn't prove Service B stopped processing.

Imagine Service B charged a customer but the response never reached Service A. Blindly retrying could charge the customer again.

For operations with side effects, retries need a reliable idempotency mechanism. A request identifier helps only if Service B can safely coordinate duplicate operations and preserve their outcomes.

The timeout itself also needs context: normal latency, acceptable response time, and the overall request deadline. Simply increasing it can hide a slowdown while tying up resources longer.

## Retry selectively, not automatically

An unchanged request rejected with HTTP 400 is generally not worth retrying. An HTTP 503 may indicate temporary unavailability, so retrying might help—but only if the operation is safe to repeat.

A practical policy limits total attempts, uses an overall time budget, and respects Retry-After when the service provides it.

Retries should be a deliberate decision, not the default reaction to every error.

## Backoff, jitter, and knowing when to stop

Exponential backoff increases the delay between attempts, reducing how aggressively a caller retries.

Yet if 100 requests fail together and all use identical delays, they may retry together too. **Jitter** spreads those attempts across time instead of creating synchronized spikes.

<figure class="article-media">
  <video controls playsinline preload="none" width="1280" height="720" poster="/assets/img/articles/retry-backoff-jitter.webp" aria-label="How backoff and jitter spread retry attempts over time">
    <source src="/assets/video/articles/retry-backoff-jitter.mp4" type="video/mp4" />
    <a href="/assets/video/articles/retry-backoff-jitter.mp4">Download animation</a>
  </video>
</figure>

If failures persist, a **circuit breaker** can temporarily stop new calls to Service B and later allow a limited number of requests to test recovery. It doesn't cancel work already in progress.

These mechanisms serve different purposes: backoff reduces retry frequency, jitter reduces synchronization, and circuit breaking avoids repeatedly calling a dependency unlikely to succeed.

## Retry policies can multiply across services

Now consider Service A → Service B → Service C.

If A makes two total attempts to B, and B makes two total attempts to C for each, one original request can cause up to **four attempts to C**. Across 100 original requests, that's potentially 400 downstream attempts.

Neither retry policy looks extreme alone. Their combined effect is the problem.

<figure class="article-media">
  <video controls playsinline preload="none" width="1138" height="640" poster="/assets/img/articles/retry-multiplication.webp" aria-label="How retry attempts multiply across dependent services">
    <source src="/assets/video/articles/retry-multiplication.mp4" type="video/mp4" />
    <a href="/assets/video/articles/retry-multiplication.mp4">Download animation</a>
  </video>
</figure>

Rather than retrying independently at every layer, decide which layer should own retries and propagate the original request's deadline. When the result is no longer needed, downstream retries should generally stop where cancellation is supported.

## The engineering decision

Retries can help with temporary faults. Under sustained overload, they can reduce the very capacity a service needs to recover.

The goal isn't to make every request eventually succeed. It's to retry only when safe and useful, while keeping extra load within an acceptable budget.
