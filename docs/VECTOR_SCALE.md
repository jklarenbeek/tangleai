# Graph vector scale

Report `624ffae02e6624a54ee1f9a20c51629069ba5e416c05b23b042f0d893e04beb1`; dated receipt `1ed0dcc894ae32897b1d9a321ad35fe72a7df28d8e2f1fd4d4ea0f98ccf157e8` (2026-12-08T22:07:16.661Z).

Released trigger: 0.40.0 at `2be71c633567e6f1e0598fdc6543259862318013`. The registered target remains complete hybrid p95 ≤ 250 ms at 10,000 source chunks, with 64-dimensional embeddings.

Status: **measured**. Native qualification: **parity-passed**. Decision: **restore-sweep**.

- Complete native hybrid p95 at 10,000 chunks does not meet the registered 250 ms target.

| Source chunks | Entities | Relations | Backend | Complete p50 ms | Complete p95 ms | Peak process RSS bytes |
| ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 100 | 200 | 100 | resident | 10.01 | 17.01 | 583761920 |
| 100 | 200 | 100 | sqlite-sweep | 22.79 | 28.15 | 583761920 |
| 100 | 200 | 100 | sqlite-native | 32.62 | 44.44 | 583761920 |
| 1000 | 2000 | 1000 | resident | 101.88 | 141.84 | 2036637696 |
| 1000 | 2000 | 1000 | sqlite-sweep | 208.05 | 279.21 | 2036637696 |
| 1000 | 2000 | 1000 | sqlite-native | 250.01 | 289.52 | 2036637696 |
| 10000 | 20000 | 10000 | resident | 1061.03 | 1625.04 | 8278695936 |
| 10000 | 20000 | 10000 | sqlite-sweep | 2520.36 | 3112.74 | 8481112064 |
| 10000 | 20000 | 10000 | sqlite-native | 2683.00 | 3507.66 | 8481112064 |

The resident oracle reads a detached snapshot of the exact same prepared corpus. Every result is compared, including ordered scores, all rejected candidates, context, citations and graph revision; only timing fields are excluded.

Golden ranking: passed. Seeded random overlap: 11 across 16 probes (registered band 0–32).

Native qualification: 160 seeded rank cases, 8 golden cases, 4 typed-array comparisons, 4 refused probes, 2 no-column fallbacks, 216 complete retrieval comparisons and 2 revision-fence cases. Actual diversions: 0.

Every raw sample is retained in the dated receipt. Fetch time measures awaited store reads, including decoding and projection. Ranking time measures the ranking phase minus its awaited store reads. Complete time surrounds the entire retrieval call, including final validation and copying. SQLite counters measure rows actually delivered by statements, not pages scanned; their elapsed time is nested within fetch time. RSS is the process lifetime high-water mark.

| Source chunks | Prepare ms | Promote ms | Resident snapshot ms | Sweep files bytes | Native files bytes | 64-D migration ms | Embedding calls | Embedded texts |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 765.95 | 5000.35 | 52.03 | 5836800 | 5836800 | 337.57 | 15 | 400 |
| 1000 | 10284.70 | 70820.79 | 565.48 | 42639360 | 42639360 | 555.53 | 127 | 4000 |
| 10000 | 348031.91 | 822713.80 | 6998.52 | 411860992 | 411860992 | 2472.89 | 1251 | 40000 |

Sweep and native storage are sampled with all database handles closed, before and after the 64-dimensional backfill. Sizes include any retained database, write-ahead log and shared-memory files. Native migrations include their real shadow validation, DDL and backfill; write counters and all physical samples remain in the receipt.

| Source chunks | Add 128-D column ms | Initialize stage ms | Prepare full stage ms | Total stage ms | Copied rows | Stage writes | Stage embedding calls | Stage file bytes |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 332.93 | 6464.82 | 12477.69 | 19337.35 | 1003 | 2317 | 15 | 17672336 |
| 1000 | 601.12 | 96959.46 | 198037.59 | 295681.25 | 10003 | 23017 | 127 | 158622344 |
| 10000 | 2173.72 | 1023058.21 | 2328109.63 | 3353490.71 | 100003 | 230017 | 1251 | 1568586512 |

The isolated 128-dimensional stage prepares every source through the existing document and graph owners, then explicitly abandons its primary reservation. It does not swap the live benchmark corpus. Staging file sizes are sampled before the staging handle closes and include its journal files; the receipt retains the full operation counters and journal digest. Atomic swap, exact zero-embedding rollback and disposal are separately qualified by the migration tests and disposable example.

Physical provider requests: 0. Untriggered corpora: memory, documents, locomo, ledger.

Runtime: v24.20.0; linux/x64; AMD Ryzen 9 5900HX with Radeon Graphics; 16 logical CPUs. Operational clocks and host data do not enter the canonical report identity.
