# Graph vector scale

Report `64a20a26b6fa4471dd4ebf6d1d25f3e1a15371b1b0c59994aa3e91c7f25fdb8e`; dated receipt `655f716050d23cd681e0b2242a0adb69f932deb6188e153a27e2295b188f45c1` (2026-12-09T23:27:27.295Z).

Released trigger: 0.40.0 at `2be71c633567e6f1e0598fdc6543259862318013`. The registered target remains complete hybrid p95 ≤ 250 ms at 10,000 source chunks, with 64-dimensional embeddings.

Status: **measured**. Native qualification: **parity-passed**. Decision: **restore-sweep**.

- Complete native hybrid p95 at 10,000 chunks does not meet the registered 250 ms target.

| Source chunks | Entities | Relations | Backend | Complete p50 ms | Complete p95 ms | Peak process RSS bytes |
| ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 100 | 200 | 100 | resident | 9.69 | 14.58 | 614510592 |
| 100 | 200 | 100 | sqlite-sweep | 22.58 | 26.77 | 614510592 |
| 100 | 200 | 100 | sqlite-native | 28.20 | 35.83 | 614510592 |
| 1000 | 2000 | 1000 | resident | 82.21 | 93.47 | 2504863744 |
| 1000 | 2000 | 1000 | sqlite-sweep | 183.92 | 204.75 | 2504863744 |
| 1000 | 2000 | 1000 | sqlite-native | 218.01 | 295.59 | 2504863744 |
| 10000 | 20000 | 10000 | resident | 992.05 | 1200.11 | 8331571200 |
| 10000 | 20000 | 10000 | sqlite-sweep | 2481.11 | 2828.95 | 8611909632 |
| 10000 | 20000 | 10000 | sqlite-native | 2629.44 | 3085.83 | 8611909632 |

The resident oracle reads a detached snapshot of the exact same prepared corpus. Every result is compared, including ordered scores, all rejected candidates, context, citations and graph revision; only timing fields are excluded.

Golden ranking: passed. Seeded random overlap: 11 across 16 probes (registered band 0–32).

Native qualification: 160 seeded rank cases, 8 golden cases, 4 typed-array comparisons, 4 refused probes, 2 no-column fallbacks, 216 complete retrieval comparisons and 2 revision-fence cases. Actual diversions: 0.

Every raw sample is retained in the dated receipt. Fetch time measures awaited store reads, including decoding and projection. Ranking time measures the ranking phase minus its awaited store reads. Complete time surrounds the entire retrieval call, including final validation and copying. SQLite counters measure rows actually delivered by statements, not pages scanned; their elapsed time is nested within fetch time. RSS is the process lifetime high-water mark.

| Source chunks | Prepare ms | Promote ms | Resident snapshot ms | Sweep files bytes | Native files bytes | 64-D migration ms | Embedding calls | Embedded texts |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 665.60 | 4564.34 | 44.97 | 5836800 | 5836800 | 337.57 | 15 | 400 |
| 1000 | 8661.31 | 62902.36 | 526.41 | 42639360 | 42639360 | 456.12 | 127 | 4000 |
| 10000 | 330101.10 | 719361.81 | 6450.80 | 411860992 | 411860992 | 5009.15 | 1251 | 40000 |

Sweep and native storage are sampled with all database handles closed, before and after the 64-dimensional backfill. Sizes include any retained database, write-ahead log and shared-memory files. Native migrations include their real shadow validation, DDL and backfill; write counters and all physical samples remain in the receipt.

| Source chunks | Add 128-D column ms | Initialize stage ms | Prepare full stage ms | Total stage ms | Copied rows | Stage writes | Stage embedding calls | Stage file bytes |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 290.61 | 6356.64 | 10532.49 | 17237.20 | 1003 | 2317 | 15 | 17672336 |
| 1000 | 458.47 | 83238.07 | 158951.81 | 242717.39 | 10003 | 23017 | 127 | 158622344 |
| 10000 | 3266.87 | 1030266.20 | 2201725.44 | 3235449.48 | 100003 | 230017 | 1251 | 1568586512 |

The isolated 128-dimensional stage prepares every source through the existing document and graph owners, then explicitly abandons its primary reservation. It does not swap the live benchmark corpus. Staging file sizes are sampled before the staging handle closes and include its journal files; the receipt retains the full operation counters and journal digest. Atomic swap, exact zero-embedding rollback and disposal are separately qualified by the migration tests and disposable example.

Physical provider requests: 0. Untriggered corpora: memory, documents, locomo, ledger.

Runtime: v24.20.0; linux/x64; AMD Ryzen 9 5900HX with Radeon Graphics; 16 logical CPUs. Operational clocks and host data do not enter the canonical report identity.
