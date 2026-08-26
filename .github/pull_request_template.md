## Scientific change

<!-- What guidance changes, and why is it needed? -->

## Public evidence

<!-- Link publications, datasets, DOIs, or stable public sources. Do not paste private data. -->

## Scope and uncertainty

<!-- State where this guidance applies, where it does not, and important uncertainty. -->

## Traceability

- Linked proposal: <!-- Closes #123, or N/A for maintenance-only changes -->
- General version: <!-- x.y.z -->
- Release sequence: <!-- positive integer; must increase -->

<!-- GitHub records the author, commits, requested reviewers, approvals, and timestamps. CI derives IDs and hashes. -->

## Checks

- [ ] The pull request is focused and keeps structured knowledge, provenance, compiled artifacts, manifest, and stable release index atomic.
- [ ] Existing IDs are preserved; retired guidance keeps its identity and tombstone.
- [ ] Every new or changed community item links its proposal issue, this pull request, merge commit, and contributor profile in `bundle/provenance.json` before release.
- [ ] `npm test` deterministically recompiles `knowledge.json` and byte-compares both fixed runtime Markdown files.
- [ ] This contains no credentials, private data, patient data, local paths, runtime configuration, or generated research output.
- [ ] I have the right to share all submitted text and evidence publicly.

> CI reports validation for the exact commit. Merge requires a different,
> eligible GitHub user to approve that commit after CI passes.
