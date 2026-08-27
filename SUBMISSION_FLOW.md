# CAUSE Community co-creation and publication flow

CAUSE Community separates public co-creation from publication into CAUSE V2G
Inference Skills.

```text
General Skills Comment or Trait-specific Skills Add submission
   ↓ triage and public scientific discussion
Maintainer publication pull request
   ↓ deterministic validation
Independent GitHub approval
   ↓ merge and versioned publication
CAUSE Sync Community
   ↓ staged verification and local catalog update
New Task selects and pins exact Skill versions
```

## 1. Anyone can co-create

General Skills are official and loaded for every Task. Use
[Comment on General Skills](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=comment-correction.yml)
to question, correct, narrow, or suggest retirement of a published General
Skills Rule, Example, or Pitfall.

Trait-specific Skills are selected as needed. Use a structured form to
[Add a Rule](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-rule.yml),
[Example](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-example.yml),
or [Pitfall](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-pitfall.yml)
with a precise Trait scope. Contributors do not create or name Skill packages.

Every Trait-specific Add submission records a specific Trait name or search
term and applicability. The user sees and confirms the final GitHub issue under
their own GitHub identity. CAUSE does not store a GitHub token merely to create
an issue.

## 2. Trait scope is reviewed before content

Contributors provide:

- a specific Trait name or search term;
- `Exact trait only` or `Trait and descendants` applicability;
- scientific scope and limitations in the submitted Rule, Example, or Pitfall.

Maintainers then resolve the search term against EFO. Before publication they
record the EFO preferred label, accession, canonical term URL, ontology version,
normalized applicability, and scope rationale in the catalog.

The Task-page Trait class is not accepted as a substitute for a specific Trait
name. An ambiguous or over-broad Trait is returned for clarification before
scientific review.

## 3. Maintainers prepare accepted Skills

An issue is never downloaded by CAUSE. A maintainer translates an accepted
submission into structured content, groups it with scientifically compatible
items by Trait scope, assigns the `skillId` and version at publication, and
records its public origin.

For a General Skills release, the pull request keeps this set atomic:

- `bundle/knowledge.json`;
- `bundle/provenance.json`;
- the two deterministically compiled Markdown files;
- `bundle/manifest.json` with byte counts and SHA-256 hashes;
- `releases.json` when the candidate is promoted to stable.

For a Trait-specific Skill version, the pull request keeps the Skill manifest,
both fixed runtime Markdown files, `SKILL.md`, structured knowledge, item-level
provenance, Trait scope, and `trait-specific-skills/catalog.json` entry atomic.
It also updates the catalog version and SHA-256 anchor in `releases.json`.

General Skills cannot be directly edited or activated from the CAUSE Community
page.

## 4. CI proves internal consistency

`npm test` validates the existing General Skills v0.1.0 compatibility contract.
It rejects invalid or reused IDs, broken references, incomplete provenance,
non-deterministic Markdown, incorrect hashes, and a stable index that disagrees
with its manifest.

Trait-specific publication must additionally validate the catalog entry,
immutable Trait scope, Skill manifest, content hashes, and provenance before the
catalog can point to that version.

CI establishes integrity and reproducibility, not scientific correctness.

## 5. A different person reviews the science

The independent reviewer examines evidence, wording, Trait scope, uncertainty,
and downstream effect on V2G inference. They must be a different GitHub user
from the contributor and approve the exact commit after CI passes. Stale
approvals must be dismissed after any new commit.

Public provenance records the submission issue, reviewed pull request, merge
commit, contributor profile, reviewer profile, and first published version.

## 6. Publication is the acceptance event

For General Skills, `releases.json` is the client-facing stable pointer. Its
`releaseSequence` always increases, while `generalVersion` communicates the
scientific compatibility level.

For Trait-specific Skills, `releases.json` first binds the reviewed catalog by
version, canonical path, and raw SHA-256. `trait-specific-skills/catalog.json`
then lists only reviewed, published Skill versions and their immutable Trait
scope. Raw issues, branches, and unmerged pull requests are never eligible.

## Sync Community

Sync Community checks and updates two sources:

1. the latest reviewed General Skills release;
2. the anchored published Trait-specific Skills catalog and every published
   package needed to make the local catalog complete.

It does not automatically load every Trait-specific Skill. A user explicitly
selects the needed Skills before starting a Task. The client stages downloads,
verifies paths, sizes, hashes, schemas, and supported app versions, then updates
its local verified catalog atomically. Any failure preserves the prior verified
state.

## Task reproducibility

Every new Agent Task starts with General Skills and may add selected
Trait-specific Skills. At launch, CAUSE records the exact version and integrity
hash of every Skill used. Running or resumed Tasks never change when Community
is synchronized.

## Audit trail

| Question | Authoritative record |
| --- | --- |
| Who submitted the change? | GitHub issue author and issue history |
| What changed? | Stable IDs and reviewed pull-request diff |
| What Trait scope applies? | Published EFO metadata and applicability mode |
| Why did it change? | Issue/PR rationale, evidence, scope, and discussion |
| Who approved it? | Independent GitHub review approval |
| What exact bytes were published? | Manifest descriptors and SHA-256 hashes |
| Which Skills did a Task use? | Task snapshot of Skill IDs, versions, and hashes |
| How is it reversed? | A later reviewed publication; history remains intact |

## Required repository protections

Before accepting third-party content, select a license and inbound contribution
terms. Protect `main` by requiring pull requests, at least one independent
approval, the validation check, resolved conversations, and dismissal of stale
approvals. Block force pushes, branch deletion, and undocumented direct pushes.
