# Contributing to CAUSE Community

CAUSE Community accepts scientific improvements to the reusable V2G Rules,
Pitfalls, and Examples used by CAUSE.

## Choose one path

### Propose a change — no Git required

Use the
[scientific guidance proposal form](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-guidance.yml).
Provide the proposed wording, public evidence, intended scope, and known
limitations. A maintainer will triage the proposal and, when appropriate,
prepare the structured version.

### Submit a version — Community Studio or Git

1. Edit the structured items in Community Studio.
2. Select **Publish & activate**. The dialog records the contributor, GitHub
   profile, proposed independent reviewer, review statement, and release notes
   in an immutable local version.
3. Run `npm test` in this repository.
4. Open one focused pull request using the repository template.
5. Request review from a GitHub user other than the contributor. The actual
   GitHub approval is the authoritative review record; names written into a
   manifest do not replace it.
6. Merge only after validation passes and the independent reviewer approves.

Local activation lets an author test a candidate in CAUSE. It does not make the
candidate official community guidance. Only a reviewed merge to `main` does.

## Contribution requirements

1. Keep each change scientific and reusable. Do not add runtime commands,
   prompts, tool instructions, credentials, private data, or machine-specific
   paths.
2. Preserve existing IDs. IDs are never reused; removed guidance becomes
   `retired` and retains a tombstone.
3. Keep the structured `knowledge.json` and the two compiled Markdown files in
   one atomic change.
4. Explain the evidence and scope of the change in the pull request.
5. Use two-person review. The contributor and independent reviewer must be
   different GitHub users, and the reviewer must approve the pull request.
6. Run `npm test` before opening a pull request.

## Content model

- Principles use `GP-####` IDs.
- Pitfalls use `PF-####` IDs.
- Examples/Patterns use `EX-####` IDs.
- `KL-####` is reserved for legacy Lesson compatibility.

Cross-references must point to active items. Titles and Markdown should be
clear, bounded, and suitable for public scientific review.

## Pull requests

Keep pull requests focused. Include:

- the scientific rationale;
- supporting public references;
- intended scope, limitations, and uncertainty;
- the linked proposal issue, when one exists.

GitHub records the pull-request author, requested reviewers, approvals, commits,
and CI result. Do not copy those machine-verifiable facts into the description.

Repository maintainers may request narrower scope, additional evidence, or
clarification of uncertainty before merging.

See [SUBMISSION_FLOW.md](SUBMISSION_FLOW.md) for the audit trail and recommended
repository protections.
