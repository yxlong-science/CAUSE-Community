# Community submission and stable release flow

CAUSE Community separates proposing knowledge from publishing knowledge:

```text
Proposal issue
   ↓ triage and public scientific discussion
Maintainer release pull request
   ↓ deterministic validation
Independent GitHub approval
   ↓ merge and stable-channel promotion
CAUSE Sync Community
   ↓ staged verification and atomic local activation
New Task snapshot
```

## 1. Anyone can propose

Use one focused form for a new [Rule](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-rule.yml),
[Example](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-example.yml),
or [Pitfall](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-pitfall.yml).
Use the [comment form](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=comment-correction.yml)
to question, correct, narrow, or propose retirement of an existing item.

The CAUSE application may prefill an item ID and observed General version, but
the user sees and confirms the final GitHub issue before submission. CAUSE does
not store a GitHub token merely to create an issue. The repository permits
prefilled standard issues for this route; they remain proposals and never bypass
the same triage and review requirements as structured forms.

## 2. Maintainers prepare accepted knowledge

An issue is never downloaded by CAUSE. A maintainer translates an accepted
proposal into structured content, assigns or preserves stable IDs, and records
its public origin in `bundle/provenance.json`.

The release change includes, as one review unit:

- `bundle/knowledge.json`;
- `bundle/provenance.json`;
- the two deterministically compiled Markdown files;
- `bundle/manifest.json` with byte counts and SHA-256 hashes;
- `releases.json` when the candidate is promoted to stable.

General cannot be edited or activated directly from Community Studio.

## 3. CI proves internal consistency

`npm test` performs dependency-free validation. It rejects:

- invalid or reused IDs and broken active references;
- hidden text controls, oversized input, or malformed metadata;
- provenance that does not cover every retained item;
- community-accepted items without canonical issue, pull-request, and
  contributor links, or a reviewed release without its merge commit;
- Markdown that differs by even one byte from deterministic compiler v1;
- incorrect byte counts, file hashes, bundle hashes, or release hashes;
- a stable index that disagrees with its manifest.

CI establishes integrity and reproducibility, not scientific correctness.

## 4. A different person reviews the science

The independent reviewer examines the evidence, wording, scope, uncertainty,
and downstream effect on V2G inference. They must be a different GitHub user
from the contributor and approve the exact commit after CI passes. Stale
approvals must be dismissed after any new commit.

For a reviewed release, public provenance records the proposal issue, reviewed
pull request, merge commit, contributor and reviewer profiles. Because a merge
commit does not exist until merge, stable promotion metadata may be completed
in a small follow-up promotion change. The stable pointer must not advance
until that traceability record is complete.

## 5. Stable promotion is the acceptance event

`releases.json` is the only client-facing channel pointer. Its
`releaseSequence` always increases, while `generalVersion` communicates the
scientific compatibility level. Paths are repository-relative; clients never
execute or follow arbitrary URLs embedded in community content.

The client fetches the index, verifies the raw manifest hash, stages all listed
files, verifies their sizes and hashes, recompiles structured knowledge, and
only then switches its local pointer. Any failure keeps the previous verified
release. Raw issues, branches, and unmerged pull requests are never eligible.

## Task reproducibility

Before a new Agent Task starts, CAUSE may check whether a later stable General
release exists. A user can sync and start or deliberately start with the
currently verified release. Offline checks use the last verified release.

Once a Task starts, its effective General and selected Trait-specific Skills
are frozen into the Task snapshot. Running or resumed Tasks never change when
Community is synchronized.

## Audit trail

| Question | Authoritative record |
| --- | --- |
| Who proposed the change? | GitHub issue author and issue history |
| What changed? | Stable item IDs and reviewed pull-request diff |
| Why did it change? | Issue/PR rationale, evidence, scope, and discussion |
| Who contributed it? | GitHub author plus `provenance.json` profile link |
| Who approved it? | Independent GitHub review approval |
| What exact bytes were released? | Manifest file descriptors and release SHA-256 |
| When did it become official? | Stable `releaseSequence`, promotion commit, and merge history |
| How is it reversed? | A later reviewed stable promotion; history remains intact |

## Required repository protections

Before accepting third-party content, select a license and inbound contribution
terms. Protect `main` by requiring:

- pull requests and at least one approval;
- dismissal of stale approvals;
- the `validate` status check and resolved conversations;
- blocked force pushes and branch deletion;
- no direct push except a documented emergency process.
