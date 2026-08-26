# General Skills bundle

This directory contains the current reviewed General Skills release:

- `knowledge.json` is the structured source of truth for General Rules,
  Examples, and Pitfalls;
- `provenance.json` records the origin of every retained item;
- `v2g_inference_rules.md` is compiler-generated Rules and Pitfalls;
- `v2g_inference_examples.md` is compiler-generated Examples;
- `manifest.json` binds the complete published set by size and SHA-256.

Do not hand-edit one Markdown file in isolation. Run `npm test`; validation
recompiles structured knowledge and requires byte-for-byte equality.

`releases.json` at repository root is the client-facing General Skills stable
pointer. A release is not official merely because files exist here: the index,
integrity checks, independent review, and GitHub history must all agree.

The two Markdown filenames are fixed compatibility paths used by the PI
`SKILL.md` and must not be renamed.
