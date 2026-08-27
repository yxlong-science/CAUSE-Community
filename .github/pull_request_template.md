## V2G Inference Skills change

<!-- Which General Skills or Trait-specific Skills Rules, Examples, or Pitfalls change, and why? -->

## Public evidence

<!-- Link publications, datasets, DOIs, or stable public sources. Do not paste private data. -->

## Scope and uncertainty

<!-- Contributors provide a Trait name, applicability, and scientific boundaries. Maintainers record the resolved EFO preferred label, accession, canonical URL, ontology version, normalized applicability, and scope rationale before publication. -->

## Traceability

- Linked proposal: <!-- Closes #123, or N/A for maintenance-only changes -->
- General Skills version: <!-- x.y.z, or unchanged -->
- Maintainer-assigned Trait-specific Skill ID and version: <!-- skillId x.y.z, or N/A -->
- Release sequence: <!-- positive integer; must increase -->

<!-- GitHub records the author, commits, requested reviewers, approvals, and timestamps. CI derives IDs and hashes. -->

## Checks

- [ ] The pull request is focused and keeps structured knowledge, provenance, compiled artifacts, manifest, and stable release index atomic.
- [ ] This change follows the correct path: Comment for General Skills, or Add for Trait-specific Skills.
- [ ] Existing IDs are preserved; retired content keeps its identity and tombstone.
- [ ] Every new or changed community item links its submission issue, this pull request, merge commit, and contributor GitHub profile before publication.
- [ ] A Trait-specific publication includes the reviewed EFO Trait scope, all five package files, its manifest and catalog entry, and the catalog anchor in `releases.json` atomically.
- [ ] Contributor-supplied Trait text has been resolved by a maintainer; no contributor-supplied accession, URL, or ontology version is trusted as publication metadata.
- [ ] `npm test` deterministically recompiles `knowledge.json` and byte-compares both fixed runtime Markdown files.
- [ ] This contains no credentials, private data, patient data, local paths, runtime configuration, or generated research output.
- [ ] I have the right to share all submitted text and evidence publicly.

> CI reports validation for the exact commit. Merge requires a different,
> eligible GitHub user to approve that commit after CI passes.
