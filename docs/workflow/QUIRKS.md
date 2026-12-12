# Reproducing defects

Use the quirk part of [the health pass](HEALTH.md). Start with a failing
test on the affected runtime. Record the smallest input, actual result
and expected behavior. Keep the fixture offline when a recorded provider
response can reproduce the problem.

For durable work, check replay, cancellation and reopening the store. For
benchmark drift, compare the inputs, runtime and command before replacing
a measurement. Preserve the reproducer and apply the checks in
[the conventions](CONVENTIONS.md). A finding without a reproduction stays
open with the evidence gathered so far.
