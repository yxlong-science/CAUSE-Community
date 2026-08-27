# V2G Inference Skills versioning and synchronization

CAUSE Community versions General Skills and Trait-specific Skills separately.
A Task records the exact versions of all V2G Inference Skills used.

## Published contracts

The General Skills v0.1.0 compatibility contracts remain unchanged:

- stable General Skills index: `cause-community-releases/v1`;
- General runtime pair: `cause-inference/v1`;
- General structured items: `cause-inference-items/v1`, compiler version `1`;
- General item provenance: `cause-inference-provenance/v1`.

The parallel Trait-specific Skills catalog begins with:

- catalog: `cause-trait-specific-skills-catalog/v1`;
- published Skill manifest: `cause-trait-specific-skill/v1`;
- published item provenance: `cause-trait-specific-skill-provenance/v1`.

The General Skills stable index and bundle remain authoritative.
The Trait-specific catalog must not reinterpret or replace that v0.1.0
contract.

The General `releaseSequence` remains tied to the General manifest. The
Trait-specific catalog advances independently through `catalogVersion`; the
stable release entry binds that catalog version to its canonical path and raw
SHA-256 without changing the General release sequence.

## General Skills versions

`releaseSequence` is a positive, monotonically increasing integer. Clients use
it only to determine whether a newer reviewed General Skills release exists. It
increases for every stable promotion, including rollback.

`generalVersion` is semantic `MAJOR.MINOR.PATCH`:

- **MAJOR** — meaning or contract changes that can materially alter prior
  interpretations or require explicit migration;
- **MINOR** — backward-compatible reviewed additions or scientifically
  meaningful refinements;
- **PATCH** — citation, wording, metadata, or narrowly corrective changes that
  do not intentionally alter the inference contract.

`minAppVersion` prevents an older CAUSE client from loading an unsupported
contract.

One General Skills release consists of:

- `knowledge.json`;
- `provenance.json`;
- `v2g_inference_rules.md`;
- `v2g_inference_examples.md`;
- `manifest.json`;
- its matching entry in `releases.json`.

The two Markdown filenames remain fixed because the frozen PI `SKILL.md`
references them by relative path. Rules and Pitfalls compile into the Rules
file; Examples compile into the Examples file.

## Trait-specific Skill versions

Maintainers organize reviewed Trait-specific Rules, Examples, and Pitfalls into
published Skill packages. Contributors do not choose a Skill package, `skillId`,
or version. Each published Trait-specific Skill receives a repository-wide
stable `skillId` and an independent semantic `skillVersion`. Its catalog entry
binds:

- Skill ID, name, version, status, and description;
- EFO preferred label, accession, canonical term URL, and ontology version;
- applicability mode: `exact` or `include-descendants`;
- minimum and maximum compatible General Skills versions;
- repository-relative manifest path and immutable manifest SHA-256;
- contributor and independent-review provenance.

Each manifest repeats the Skill identity, version, Trait class hints, immutable
Trait scope, and General Skills compatibility range from the catalog. It then
binds exactly five files by canonical filename, byte count, and SHA-256:
`v2g_inference_rules.md`, `v2g_inference_examples.md`, `SKILL.md`,
`knowledge.json`, and `provenance.json`.

A published Trait scope is immutable within that Skill version. Changing the
EFO concept or applicability mode requires a new Skill version. A change that
widens scope must never be presented as a metadata-only correction.

## Deterministic General Skills compiler

Compiler v1 owns the General Skills document skeleton and numbering. It filters
retired items, sorts by stable number, and emits exact UTF-8/LF Markdown. CI
recompiles from `bundle/knowledge.json` and performs byte-for-byte comparison.

Changing compiler behavior or a frozen fragment requires a new compiler
contract and an appropriate `minAppVersion`; it must not be hidden inside a
content-only release.

## Stable identities and provenance

- General Skills item IDs are permanent and never reused.
- Trait-specific Skill IDs are permanent and never reused.
- Retirement retains identities and a tombstone or retired catalog entry.
- Every published item records public origin and first published version.
- Community-accepted content links its issue, reviewed pull request,
  contributor GitHub profile, reviewer GitHub profile, and merge commit.

GitHub approvals and merge history are authoritative for process. File metadata
makes that history discoverable but cannot replace an actual approval.

## Sync Community and activation

Clients treat synchronization as a transaction:

1. fetch `releases.json` and validate its General pointer and Trait-specific
   catalog anchor;
2. fetch the catalog from the anchored path and verify its version and raw
   SHA-256;
3. reject unsupported app or schema versions;
4. stage published Skill manifests and verify their catalog hashes;
5. stage every published package file and verify exact filename, size, and
   SHA-256;
6. validate structured content, provenance, and Skill metadata;
7. atomically update the local verified General Skills and Trait-specific
   Skills catalog.

Sync Community updates availability; it does not silently select
Trait-specific Skills. Network failure, mismatch, unsupported schema, or invalid
content leaves the prior verified state intact.

At Task launch, CAUSE records the General Skills version and every selected
Trait-specific Skill ID, version, and integrity hash. Running and resumed Tasks
remain pinned to that snapshot.

Rollback publishes a prior verified scientific state under a new, later
version or release sequence. It never rewrites history or silently changes an
existing Task.
