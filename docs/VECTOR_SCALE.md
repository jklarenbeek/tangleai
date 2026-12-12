# Graph vector scale

Report `692fecbcbfe27a29a89c3592e66f21b35147cfb459857c491887e55440a7a04c`; dated receipt `98ab56828826adb736822f91a62085be51df86ff760432f59cfbef469a55dab2` (2026-12-11T19:54:33.569Z).

Released trigger: 0.40.0 at `2be71c633567e6f1e0598fdc6543259862318013`. The registered target remains complete hybrid p95 ≤ 250 ms at 10,000 source chunks, with 64-dimensional embeddings.

Status: **measured**. Native qualification: **parity-passed**. Decision: **restore-sweep**.

- Complete native hybrid p95 at 10,000 chunks does not meet the registered 250 ms target.

| Source chunks | Entities | Relations | Backend | Complete p50 ms | Complete p95 ms | Peak process RSS bytes |
| ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 100 | 200 | 100 | resident | 11.47 | 15.05 | 558919680 |
| 100 | 200 | 100 | sqlite-sweep | 22.62 | 26.60 | 558919680 |
| 100 | 200 | 100 | sqlite-native | 26.73 | 41.51 | 558919680 |
| 1000 | 2000 | 1000 | resident | 72.37 | 77.83 | 1979727872 |
| 1000 | 2000 | 1000 | sqlite-sweep | 158.93 | 172.01 | 1986199552 |
| 1000 | 2000 | 1000 | sqlite-native | 186.88 | 197.88 | 1986199552 |
| 10000 | 20000 | 10000 | resident | 876.78 | 1047.89 | 8312291328 |
| 10000 | 20000 | 10000 | sqlite-sweep | 2130.49 | 2388.11 | 8606715904 |
| 10000 | 20000 | 10000 | sqlite-native | 2509.23 | 2985.60 | 8606715904 |

The resident oracle reads a detached snapshot of the exact same prepared corpus. Every result is compared, including ordered scores, all rejected candidates, context, citations and graph revision; only timing fields are excluded.

Golden ranking: passed. Seeded random overlap: 11 across 16 probes (registered band 0–32).

Native qualification: 160 seeded rank cases, 8 golden cases, 4 typed-array comparisons, 4 refused probes, 2 no-column fallbacks, 216 complete retrieval comparisons and 2 revision-fence cases. Actual diversions: 0.

Every raw sample is retained in the dated receipt. Fetch time measures awaited store reads, including decoding and projection. Ranking time measures the ranking phase minus its awaited store reads. Complete time surrounds the entire retrieval call, including final validation and copying. SQLite counters measure rows actually delivered by statements, not pages scanned; their elapsed time is nested within fetch time. RSS is the process lifetime high-water mark.

| Source chunks | Prepare ms | Promote ms | Resident snapshot ms | Sweep files bytes | Native files bytes | 64-D migration ms | Embedding calls | Embedded texts |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 619.23 | 4496.11 | 51.92 | 5844992 | 5844992 | 300.45 | 15 | 400 |
| 1000 | 8732.78 | 55996.48 | 500.92 | 42647552 | 42647552 | 410.05 | 127 | 4000 |
| 10000 | 289943.39 | 663498.37 | 5688.86 | 411869184 | 411869184 | 2479.93 | 1251 | 40000 |

Sweep and native storage are sampled with all database handles closed, before and after the 64-dimensional backfill. Sizes include any retained database, write-ahead log and shared-memory files. Native migrations include their real shadow validation, DDL and backfill; write counters and all physical samples remain in the receipt.

| Source chunks | Add 128-D column ms | Initialize stage ms | Prepare full stage ms | Total stage ms | Copied rows | Stage writes | Stage embedding calls | Stage file bytes |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 276.22 | 5671.98 | 10415.93 | 16422.37 | 1003 | 2317 | 15 | 17680528 |
| 1000 | 543.66 | 71447.46 | 140712.27 | 212801.78 | 10003 | 23017 | 127 | 158630536 |
| 10000 | 2191.88 | 883423.69 | 1892343.32 | 2778110.83 | 100003 | 230017 | 1251 | 1568594704 |

The isolated 128-dimensional stage prepares every source through the existing document and graph owners, then explicitly abandons its primary reservation. It does not swap the live benchmark corpus. Staging file sizes are sampled before the staging handle closes and include its journal files; the receipt retains the full operation counters and journal digest. Atomic swap, exact zero-embedding rollback and disposal are separately qualified by the migration tests and disposable example.

Physical provider requests: 0. Untriggered corpora: memory, documents, locomo, ledger.

Runtime: v24.20.0; linux/x64; AMD Ryzen 9 5900HX with Radeon Graphics; 16 logical CPUs. Operational clocks and host data do not enter the canonical report identity.
