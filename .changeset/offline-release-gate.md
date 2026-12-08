---
"@tangleai/store": patch
---

The PostgreSQL leg's container asks for a password from 127.0.0.1 too (`POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256`). On the host's network the image would otherwise trust every local connection, so a test of a refused password would prove nothing. The release gate's browsers run offline, in a network namespace that holds only loopback, so 0.95.0's gate did not run the live AI tier's browser test, and a release gate makes no model call unless the operator decides one may. No text keys added, changed or removed.
