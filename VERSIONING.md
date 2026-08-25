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
- `KL-####` Lessons exist only for legacy compatibility. New reusable guidance
  belongs in Principles unless the content contract is versioned explicitly.

The active pointer is small and mutable; version directories are content
addressed and immutable.
