# <img src="./assets/cause-community-lockup.svg" alt="CAUSE Community — Community-driven AI-co-scientist Unified Selection of Effectors" width="560">

CAUSE Community is the public, independently versioned home for the reviewed
scientific knowledge that guides CAUSE variant-to-gene (V2G) reasoning.

It is physically separate from the CAUSE application, runtime state, MCP
configuration, credentials, and research outputs. This repository contains
scientific guidance only.

## What users do

The CAUSE Community page is a read-only view of the current General Rules,
Examples, and Pitfalls. Users can:

- propose a [Rule](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-rule.yml),
  [Example](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-example.yml),
  or [Pitfall](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-pitfall.yml);
- [comment on or correct published guidance](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=comment-correction.yml);
- use **Sync Community** in CAUSE to install the latest reviewed stable release.

CAUSE may open a prefilled standard issue from its Add or Comment action so the
user can inspect and submit it with their own GitHub identity. Blank issues are
enabled specifically for that application route; maintainers triage them under
the same proposal-only policy as the structured forms.

An issue is a proposal, not executable guidance. Only independently reviewed,
validated content promoted through `releases.json` is available to CAUSE.

## Stable sync contract

```text
GitHub issue
    ↓ scientific review and maintainer preparation
Reviewed pull request
    ↓ deterministic compiler + integrity CI
Stable release index (`releases.json`)
    ↓ staged download, hash verification, atomic local activation
New CAUSE Task snapshot
```

`releases.json` exposes one deliberately small `stable` channel. It carries a
monotonic `releaseSequence`, semantic `generalVersion`, `minAppVersion`, only
repository-relative paths, release hashes, and review provenance. CAUSE stages
all files, validates them, and changes its local pointer only after every check
passes. A failed or offline sync leaves the last verified local release intact.

Running and resumed Tasks stay pinned to their original General release. A
sync affects only subsequently started Tasks.

## Repository layout

- `releases.json` — stable-channel index consumed by CAUSE.
- `bundle/knowledge.json` — structured General Rules, Pitfalls, and Examples.
- `bundle/provenance.json` — per-item origin and accepted-contribution links.
- `bundle/v2g_inference_rules.md` — compiled runtime Rules and Pitfalls.
- `bundle/v2g_inference_examples.md` — compiled runtime Examples.
- `bundle/manifest.json` — release metadata and raw file descriptors.
- `schema/` — public JSON contracts.
- `scripts/compiler.mjs` — deterministic compiler v1.
- `scripts/validate.mjs` — dependency-free structural, compiler, and integrity validation.

The two Markdown filenames are a compatibility contract with the frozen PI
`SKILL.md` and must not be renamed.

## Validate locally

```bash
npm test
```

Validation recompiles `knowledge.json` and byte-compares both Markdown files;
checks item IDs and cross-references; verifies provenance coverage, sizes, and
SHA-256 hashes; and confirms that the stable index exactly matches the
manifest. Editing only a compiled Markdown file cannot pass CI.

Read [CONTRIBUTING.md](CONTRIBUTING.md),
[SUBMISSION_FLOW.md](SUBMISSION_FLOW.md), and [VERSIONING.md](VERSIONING.md)
before proposing or publishing a change.

Never add secrets, API keys, local paths, MCP configuration, patient data,
private datasets, or generated research artifacts.

No software or content license has been selected yet. Third-party scientific
text must not be merged until the repository owner selects a license and
documents inbound contribution terms.
