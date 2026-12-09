# Graph vector scale

Report `6062ca85f45f224da0e58f5659b9eaab48b78b3aec15dd98e964a1e69d30aa0c`; dated receipt `7cd4e65c5095093b2b2535285594c514a401f6539de165fa90e92731587be05e` (2026-12-09T03:51:12.780Z).

Released trigger: 0.40.0 at `2be71c633567e6f1e0598fdc6543259862318013`. The registered target remains complete hybrid p95 ≤ 250 ms at 10,000 source chunks, with 64-dimensional embeddings.

Status: **measured**. Native qualification: **parity-passed**. Decision: **restore-sweep**.

- Complete native hybrid p95 at 10,000 chunks does not meet the registered 250 ms target.

| Source chunks | Entities | Relations | Backend | Complete p50 ms | Complete p95 ms | Peak process RSS bytes |
| ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 100 | 200 | 100 | resident | 8.60 | 14.12 | 594726912 |
| 100 | 200 | 100 | sqlite-sweep | 21.57 | 29.36 | 595406848 |
| 100 | 200 | 100 | sqlite-native | 24.95 | 37.84 | 595406848 |
| 1000 | 2000 | 1000 | resident | 71.22 | 79.63 | 2051837952 |
| 1000 | 2000 | 1000 | sqlite-sweep | 171.75 | 209.65 | 2056491008 |
| 1000 | 2000 | 1000 | sqlite-native | 187.80 | 258.05 | 2056491008 |
| 10000 | 20000 | 10000 | resident | 1007.16 | 1451.45 | 8276840448 |
| 10000 | 20000 | 10000 | sqlite-sweep | 2600.57 | 3140.80 | 8361918464 |
| 10000 | 20000 | 10000 | sqlite-native | 2717.60 | 3521.27 | 8361918464 |

The resident oracle reads a detached snapshot of the exact same prepared corpus. Every result is compared, including ordered scores, all rejected candidates, context, citations and graph revision; only timing fields are excluded.

Golden ranking: passed. Seeded random overlap: 11 across 16 probes (registered band 0–32).

Native qualification: 160 seeded rank cases, 8 golden cases, 4 typed-array comparisons, 4 refused probes, 2 no-column fallbacks, 216 complete retrieval comparisons and 2 revision-fence cases. Actual diversions: 0.

Every raw sample is retained in the dated receipt. Fetch time measures awaited store reads, including decoding and projection. Ranking time measures the ranking phase minus its awaited store reads. Complete time surrounds the entire retrieval call, including final validation and copying. SQLite counters measure rows actually delivered by statements, not pages scanned; their elapsed time is nested within fetch time. RSS is the process lifetime high-water mark.

| Source chunks | Prepare ms | Promote ms | Resident snapshot ms | Sweep files bytes | Native files bytes | 64-D migration ms | Embedding calls | Embedded texts |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 718.79 | 4742.97 | 41.52 | 5836800 | 5836800 | 400.11 | 15 | 400 |
| 1000 | 9718.65 | 66635.48 | 492.98 | 42639360 | 42639360 | 431.84 | 127 | 4000 |
| 10000 | 304904.15 | 741361.53 | 6425.70 | 411860992 | 411860992 | 2354.35 | 1251 | 40000 |

Sweep and native storage are sampled with all database handles closed, before and after the 64-dimensional backfill. Sizes include any retained database, write-ahead log and shared-memory files. Native migrations include their real shadow validation, DDL and backfill; write counters and all physical samples remain in the receipt.

| Source chunks | Add 128-D column ms | Initialize stage ms | Prepare full stage ms | Total stage ms | Copied rows | Stage writes | Stage embedding calls | Stage file bytes |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 278.83 | 6220.03 | 11554.37 | 18101.12 | 1003 | 2317 | 15 | 17672336 |
| 1000 | 552.60 | 80590.34 | 157502.37 | 238716.03 | 10003 | 23017 | 127 | 158622344 |
| 10000 | 2168.65 | 1150882.24 | 2313784.61 | 3466975.36 | 100003 | 230017 | 1251 | 1568586512 |

The isolated 128-dimensional stage prepares every source through the existing document and graph owners, then explicitly abandons its primary reservation. It does not swap the live benchmark corpus. Staging file sizes are sampled before the staging handle closes and include its journal files; the receipt retains the full operation counters and journal digest. Atomic swap, exact zero-embedding rollback and disposal are separately qualified by the migration tests and disposable example.

Physical provider requests: 0. Untriggered corpora: memory, documents, locomo, ledger.

Runtime: v24.20.0; linux/x64; AMD Ryzen 9 5900HX with Radeon Graphics; 16 logical CPUs. Operational clocks and host data do not enter the canonical report identity.
