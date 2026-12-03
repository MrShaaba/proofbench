# ProofBench

A local visual acceptance workbench for a delivery artifact, declarative contract and supplied test evidence. JavaScript / Node.js 22 standard library; no dependencies, AI, hosted services or internet runtime.

```sh
npm test
npm start
```

Open http://localhost:4332. Load matching, stale, changed-artifact and missing-check examples; edit the JSON bundle; evaluate; inspect each explanation and the previous evaluation diff. Import/export JSON is bounded to 1 MB.

The engine checks SHA-256 content binding, exact revision, required check presence, age at an explicit `asOf` timestamp and reported status. Fail dominates unknown; missing/stale/future evidence is unknown. Duplicate evidence IDs reject the bundle. Unrequired evidence is reported separately by the API. Timestamps must be valid ISO 8601 calendar dates with seconds and explicit `Z` or `±HH:MM` timezone offsets; timezone-less values are rejected. Hexadecimal digest case is normalized for comparison. Evaluation does not run uploaded code or authenticate test producers. A pass means the supplied contract matches the supplied evidence, not that the artifact is safe or independently tested.

All examples are generated synthetic records. This prototype has not been validated for production use. Practical next development areas include richer declarative acceptance predicates, signed producer identity, large-bundle indexing and explicit supersession semantics. Concurrent multi-user persistence is not implemented.
