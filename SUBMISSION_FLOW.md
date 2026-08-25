# Community submission flow

CAUSE Community uses one simple public entry point and one controlled release
path:

```text
Proposal form → Community Studio candidate → pull request → CI → independent approval → merge
```

## 1. Anyone can propose

Open the
[scientific guidance proposal form](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-guidance.yml).
No fork, branch, command line, or JSON editing is required. The proposal must
state the scientific change, public evidence, scope, and uncertainty. Never put
credentials, patient data, private datasets, or local machine details in an
issue.

## 2. Community Studio creates the candidate

An editor applies an accepted proposal to stable structured item IDs. Selecting
**Publish & activate** automatically saves the exact draft and creates an
immutable, hash-verified version under `bundle/versions/`. Contributor and
local-review attribution can be retained as version metadata, but those fields
are not proof of GitHub identity or approval.

This activation is local. It allows the editor to test the candidate in CAUSE
without granting it community-wide authority.

## 3. One pull request carries the release

The pull request contains the new immutable version, the small active pointer,
and the generated scientific artifacts as one atomic change. Its template asks
only for information that cannot be derived from GitHub or the files:

- scientific rationale and public evidence;
- scope, limitations, and uncertainty;
- linked proposal issue.

GitHub already records the pull-request author, requested reviewers, approvals,
commits, and timestamps. CI derives IDs and hashes from the candidate rather
than asking the author to copy them into prose.

## 4. Machines verify structure; a person verifies science

CI runs `npm test` and rejects broken hashes, invalid IDs or references,
malformed manifests, unsafe hidden controls, and invalid active pointers.
Scientific correctness is reviewed in the pull request. The reviewer must be a
different GitHub user and must record approval through GitHub; a typed name or
checkbox alone is not approval.

Any new commit after approval should dismiss the old approval and require a new
review.

The standalone repository validator deliberately does not duplicate CAUSE's
full `knowledge.json` to Markdown compiler. Community Studio compiles the pair
when publishing and the CAUSE runtime recompiles and compares it when loading.
Extracting that compiler into a shared, independently tested package is the
remaining CI hardening step; until then, hand-written version directories must
not be accepted.

## 5. Merge is acceptance

The merge commit binds the complete diff, contributor, reviewer, discussion,
CI result, and timestamp. Only the reviewed state on `main` is official CAUSE
Community guidance. Rollback changes the active pointer to an older immutable
version; it never deletes or rewrites the rejected version or its history.

## Audit trail

| Question | Authoritative record |
| --- | --- |
| Who proposed the change? | GitHub issue author and proposal history |
| What changed? | Pull-request diff and stable item IDs |
| Why did it change? | Rationale, evidence, scope, and discussion in the pull request |
| Who authored the version? | Manifest attribution plus pull-request author/commits |
| Who independently approved it? | GitHub review approval |
| What exact content was approved? | Bundle/version SHA-256 and reviewed commit SHA |
| Did automated checks pass? | GitHub Actions result on the reviewed commit |
| When did it become official? | Merge commit on `main` |
| How is it reversed? | A later reviewed pointer change; history remains intact |

## Required repository protections

Before merging third-party content, the owner must also select an explicit
repository/content license and document the inbound contribution terms. Until
then, proposals can be discussed but third-party scientific text should not be
merged.

After at least one independent reviewer has been added, the repository owner
should protect `main` with these settings:

- require a pull request before merging;
- require at least one approval and dismiss stale approvals;
- require the `validate` status check and resolved conversations;
- block force pushes and branch deletion;
- prevent direct pushes except an explicitly documented emergency path.

These settings enforce the process. Templates describe it but cannot enforce it
on their own.

## Target one-click Studio experience

The next application step is a **Submit to Community** action shown after local
publication. On first use it connects the contributor's GitHub identity, asks
only for rationale, public evidence, and uncertainty, then automatically:

1. verifies the just-published bundle;
2. creates a `community/<short-version-sha>` branch;
3. commits only `bundle/active.json` and that exact new version directory;
4. pushes the branch and opens a prefilled pull request.

It must never run `git add .`, include `draft.json` or mutation locks, stage
research data, push directly to `main`, choose its own reviewer, or merge the
pull request. GitHub authentication, CI, review request, and approval remain
separate, visible steps.
