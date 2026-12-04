# Release acceptance validation — 4 December 2026

- All 14 Node tests pass: required/optional semantics, numeric and boolean boundaries, missing/expired/prior-version results, newest-result selection, conflicting same-time readings, future results, expiry boundaries, duplicate IDs, invalid types/operators, timezone/calendar validation and changed/removed criteria.
- HTTP tests exercise all five example scenarios, readiness comparisons, malformed plans, unsupported scenarios and page serving.
- Local Chrome checks passed for all five scenarios; editing a threshold changed readiness and appeared in the comparison. Editing or submitting invalid JSON cleared the previous decision and disabled export. Exported plans could be imported and reevaluated.
- Desktop and 390-pixel mobile screenshots were captured; the mobile view was inspected. No horizontal page overflow, page exceptions or external browser requests were observed.

Tests use invented release plans and supplied results. No actual release, test runner, deployment integration or target Linux environment was exercised. The application has no persistent release history; users must export plans to retain them. Browser-check files and screenshots remain local under `.artifacts/`.
