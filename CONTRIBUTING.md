# Contributing to CAUSE Community

CAUSE Community accepts evidence-backed improvements to the reusable General
Rules, Pitfalls, and Examples used in CAUSE V2G reasoning.

General is intentionally read-only in the application. Contributors do not
edit or activate official guidance directly.

## The simple contribution path

Choose the matching GitHub form:

- [Propose a Rule](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-rule.yml)
- [Propose an Example](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-example.yml)
- [Propose a Pitfall](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-pitfall.yml)
- [Comment on existing guidance](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=comment-correction.yml)

No fork, branch, JSON editing, or command line is required. GitHub records the
public identity and discussion. A maintainer may refine wording or scope before
turning an accepted proposal into a pull request.

Submitting an issue does not make it active. The CAUSE client never downloads
raw issues, pull-request branches, or unreviewed content.

## Scientific requirements

Every proposal must provide:

1. the smallest reusable scientific change;
2. public evidence supporting material claims;
3. intended scope, limitations, and uncertainty;
4. related or potentially conflicting item IDs when known;
5. confirmation that the contributor has the right to share the material.

Do not submit prompts, runtime commands, tool instructions, credentials,
private data, patient-level data, local paths, or MCP configuration.

## Maintainer release work

Maintainers translate accepted proposals into structured items. They must:

1. preserve every existing stable ID;
2. assign new monotonically increasing IDs (`GP-####`, `PF-####`, or `EX-####`);
3. keep `knowledge.json`, `provenance.json`, both compiled Markdown files,
   `manifest.json`, and `releases.json` consistent;
4. record accepted community origin in `provenance.json`, including the issue,
   pull request, contributor profile, and release in which the item first appears;
5. increase `releaseSequence` for every promoted stable release and update
   `generalVersion` according to [VERSIONING.md](VERSIONING.md);
6. run `npm test` and request review from a different GitHub user.

The fixed runtime files remain:

- `v2g_inference_rules.md` — active Rules plus active Pitfalls;
- `v2g_inference_examples.md` — active Examples.

Generate them with compiler v1. Never hand-edit them independently of
`knowledge.json`. CI recompiles and byte-compares both files.

## Review and acceptance

Machines verify structure, deterministic compilation, hashes, file sizes,
stable-index consistency, and traceability fields. A qualified person verifies
scientific correctness, evidence quality, appropriate scope, and uncertainty.

The contributor and independent reviewer must be different GitHub users. The
reviewer must approve the exact pull-request commit after CI passes. New commits
after approval require a fresh review.

Only a reviewed state promoted by `releases.json` is official General guidance.
Merge history is retained; rollback promotes a prior verified release rather
than deleting scientific history.

## Content model

- Rules/Principles use `GP-####` IDs.
- Pitfalls use `PF-####` IDs.
- Examples/Patterns use `EX-####` IDs.
- `KL-####` is reserved for legacy Lesson compatibility.

IDs are never reused. Retired items remain in structured knowledge with a
tombstone. Active cross-references must point to active items.

## License gate

The repository owner must choose an explicit repository/content license and
document inbound contribution terms before third-party scientific text is
merged. Issues may be discussed before that decision, but acceptance must wait.
