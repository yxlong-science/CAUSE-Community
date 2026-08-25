# Versioning and immutability

CAUSE Community uses two compatible contracts:

- runtime bundle API: `cause-inference/v1`;
- structured knowledge API: `cause-inference-items/v1`, compiler version `1`.

## Rules

- `knowledge.json`, `v2g_inference_rules.md`, and
  `v2g_inference_examples.md` are published atomically.
- The two Markdown files are the exact runtime artifacts compiled from the
  structured knowledge.
- Item IDs are permanent and never reused.
- Retiring an item preserves its identity and tombstone.
- Published community versions are immutable. Any edit creates a new version
  with new hashes.
- Rollback reactivates an earlier immutable version; it does not rewrite
  history.
- A local activation is a testable candidate. A merge to `main` after CI and
  independent GitHub approval is the official community acceptance event.
- GitHub pull-request authorship, review approval, merge commit, and CI result
  are the authoritative process record. Manifest attribution is content
  metadata and cannot substitute for an actual review approval.
- `KL-####` Lessons exist only for legacy compatibility. New reusable guidance
  belongs in Principles unless the content contract is versioned explicitly.

The active pointer is small and mutable; version directories are immutable and
hash-verified. The manifest hash protects the complete stored release, while
GitHub's reviewed commit SHA binds the release files to the public approval
record.
