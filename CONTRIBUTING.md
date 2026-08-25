# Contributing to CAUSE Community

CAUSE Community accepts scientific improvements to the reusable V2G Rules,
Pitfalls, and Examples used by CAUSE.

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
   different people.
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
- affected item IDs;
- the contributor and independent reviewer;
- validation output from `npm test`.

Repository maintainers may request narrower scope, additional evidence, or
clarification of uncertainty before merging.
