# ProofBench

An offline release-acceptance workbench. Define the criteria a release must meet, enter test outcomes and measurements, and inspect a reproducible **ready**, **blocked** or **incomplete** decision with a reason for every criterion.

Built with JavaScript and Node.js 22 standard libraries. No package installation, model runtime, external account or network service is needed.

```sh
npm test
npm start
```

Open http://localhost:4332. Try the five release scenarios, edit the JSON plan, evaluate changes, and import or export a plan. Examples are fictional. The browser keeps the previous successful evaluation for comparison; it does not persist plans after a reload. Save your plan with Export.

## Acceptance criteria

A plan uses `schema: "release-acceptance-v1"`, a `release` with ID/name/version, an explicit `asOf` timestamp, a `criteria` list and recorded `results`.

Each criterion has a unique ID, title, required/optional flag, maximum result age and either:

- A boolean target: for example, core workflows complete or release notes reviewed.
- A numeric target and operator (`lte`, `gte` or `eq`): for example, response time at most 250 ms or replay completion rate at least 99%.

A result names its criterion, release ID and version, observation timestamp and measured value. Numeric units are declared on the criterion; callers must supply values in that unit. No unit conversion or tolerance is inferred. Numeric equality uses JavaScript number equality.

## Decision rules

1. Select results for the exact release ID and version, observed at or before `asOf`.
2. Use the most recent observation for each criterion. Later results supersede earlier ones. Conflicting values at the same latest timestamp leave the criterion unknown.
3. Missing, future-only or expired results remain unknown. Maximum age is inclusive. Do not fall back to an older reading when the newest reading conflicts or expires.
4. Any failed required criterion blocks the release. Otherwise, any unknown required criterion makes it incomplete. All required criteria passing makes it ready. Optional criteria are advisory and remain visible.
5. Compare the previous evaluation with the current one, including changed thresholds, removed criteria and release/version changes. Results unused by the current decision are listed separately.

At least one criterion must be required. Input is limited to 100 criteria, 1,000 results and 1 MB. Duplicate criterion/result IDs, wrong value types and invalid timestamps reject the plan. Dates require an explicit timezone. Plans from the earlier model are incompatible; use a current example as the starting format.

Readiness reflects supplied results and declared criteria. ProofBench does not run tests, inspect application code, deploy releases or establish production suitability.

## Next development areas

A form-based criterion editor, saved release history, result import mappings, unit-aware measurements and richer acceptance expressions are potential extensions. They are not implemented in this prototype.

## License

MIT. See `LICENSE`.
