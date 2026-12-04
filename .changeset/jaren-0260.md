---
"@tangleai/mas": minor
"@tangleai/pipeline": minor
"@tangleai/hera": minor
"@tangleai/os": minor
---

Build on Jaren 0.260.0, whose `toMermaid` prints a flowchart node id Mermaid cannot read (one holding a blank, `;`, `@`, a bracket or an arrow, or opening with a keyword such as `end`) by an alias, with the id as its label, and whose `dag-to-flowchart` stylesheet reads it back by that name. A MAS workflow, pipeline or Hera trajectory whose task ids are of that kind now draws as a flowchart instead of printing Mermaid source that does not parse; ids Mermaid reads (`t:create` among them) print exactly as before, so no shipped diagram changes. The desktop's first load: 635,572 bytes minified, 200,263 gzip.
