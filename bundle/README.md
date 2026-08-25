# Bundle storage

The files in this directory are the synchronized CAUSE scientific baseline.

Community Studio stores immutable releases under `versions/` and selects one
with `active.json`. Local drafts and mutation locks are intentionally ignored.
If `active.json` is absent, CAUSE falls back to its packaged, hash-verified
built-in baseline.

Do not edit a published version directory. Create and review a new version
instead.
