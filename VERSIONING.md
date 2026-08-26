# Versioning, synchronization, and immutability

CAUSE Community exposes three compatible contracts:

- stable-channel API: `cause-community-releases/v1`;
- runtime pair API: `cause-inference/v1`;
- structured knowledge API: `cause-inference-items/v1`, compiler version `1`;
- item provenance API: `cause-inference-provenance/v1`.

## Two version numbers serve different purposes

`releaseSequence` is a positive, monotonically increasing integer. Clients use
it only to decide whether a newer reviewed release exists. It must increase for
every stable promotion, including rollback.

`generalVersion` is semantic `MAJOR.MINOR.PATCH`:

- **MAJOR** — meaning or contract changes that can materially alter prior
  interpretations or require explicit migration;
- **MINOR** — backward-compatible reviewed additions or scientifically
  meaningful refinements;
- **PATCH** — citation, wording, metadata, or narrowly corrective changes that
  do not intentionally alter the inference contract.

`minAppVersion` prevents an older CAUSE client from loading a release whose
contract it cannot safely interpret. It is not a recommendation to auto-update
the application.

## Atomic published set

One General release consists of:

- `knowledge.json`;
- `provenance.json`;
- `v2g_inference_rules.md`;
- `v2g_inference_examples.md`;
- `manifest.json`;
- its matching entry in `releases.json`.

The two Markdown filenames are fixed because the frozen PI `SKILL.md` refers to
them by relative path. Rules and Pitfalls compile into the rules file; Examples
compile into the examples file.

The manifest contains raw byte counts and SHA-256 values for every file, plus:

- `bundleSha256` over the runtime Markdown pair;
- `releaseSha256` over the pair, structured knowledge, and provenance;
- canonical structured `knowledgeSha256` for content identity.

The release index includes the raw manifest hash. This prevents a client from
accepting a manifest other than the one independently reviewed for that stable
channel entry.

## Deterministic compiler

Compiler v1 owns the document skeleton and numbering. It filters retired items,
sorts by stable number, and emits exact UTF-8/LF Markdown. The frozen template
fragments are protected by known hashes. CI recompiles from `knowledge.json`
and performs byte-for-byte comparison.

Changing compiler behavior or a frozen document fragment requires a new
compiler contract and an appropriate `minAppVersion`; it must not be smuggled
into a content-only release.

## Stable identities and provenance

- Item IDs are permanent and never reused.
- Retirement retains the item and adds a tombstone.
- Every retained item has exactly one `provenance.json` entry.
- Built-in material is marked `official-general`.
- Accepted community material is marked `community-accepted` and links its
  proposal issue, reviewed pull request, contributor GitHub profile, and first
  General version.
- Release-level provenance in `releases.json` records the contributor,
  independent reviewer, reviewed pull request, and merge commit.

GitHub approvals and merge history are authoritative for process. File metadata
makes that history discoverable but cannot replace an actual approval.

## Client activation and rollback

Clients treat synchronization as a transaction:

1. fetch and validate `releases.json`;
2. reject unsupported `minAppVersion`;
3. stage the manifest and verify its raw hash;
4. stage every file and verify exact path, size, and SHA-256;
5. validate structured content and deterministic compilation;
6. atomically switch the local verified pointer.

No file becomes active early. Network failure, mismatch, unsupported schema, or
invalid content leaves the old release untouched.

Rollback promotes a previously verified scientific state with a new, higher
`releaseSequence`; it never lowers the sequence, rewrites history, or silently
changes an existing Task snapshot.
