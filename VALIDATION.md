# Validation — 3 December 2026

- Nine Node unit tests passed: matching contract, artifact tampering, stale/missing evidence, revision mismatch, failure precedence, duplicate/future evidence and revision diff.
- Local HTTP API returned the expected pass result for the fixture.
- Headless Chrome rendered the desktop interface, switched tampered content to FAIL and missing evidence to UNKNOWN, and rendered at 390 px without horizontal page overflow. No browser page exceptions were observed.
- Desktop screenshot was visually inspected; mobile screenshot captured. Screenshots are local-only under `.artifacts/`.

The tests do not establish evidence producer authenticity or correctness of claimed test execution. Live services and other operating systems were not tested. No code from imports is executed.

Timezone-less and invalid calendar timestamps are rejected; explicit offset equivalence and uppercase hexadecimal digest normalization are covered.
