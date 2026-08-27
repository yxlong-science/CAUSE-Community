# Contributing to CAUSE Community

CAUSE Community is the public co-creation home for the Rules, Examples, and
Pitfalls that make up CAUSE V2G Inference Skills.

## Choose the correct contribution path

### Comment on General Skills

General Skills are official, versioned, and loaded for every Task. They are not
directly editable through CAUSE Community. Use
[Comment on General Skills](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=comment-correction.yml)
to question, correct, narrow, or suggest retirement of a published General
Skills Rule, Example, or Pitfall.

### Add to Trait-specific Skills

Trait-specific Skills are loaded only when selected for a Task. Use one focused
form to co-create a candidate item:

- [Add a Trait-specific Rule](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-rule.yml)
- [Add a Trait-specific Example](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-example.yml)
- [Add a Trait-specific Pitfall](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-pitfall.yml)

Each form asks for a specific Trait name or search term and applicability:
`Exact trait only` or `Trait and descendants`. Contributors submit a Rule,
Example, or Pitfall—not a Skill package, Skill name, or publication metadata.
Maintainers resolve the EFO term, organize accepted items into Trait-specific
Skills, and assign published Skill IDs and versions. No fork, branch, JSON
editing, or command line is required. GitHub records the public identity and
discussion.

CAUSE may open a prefilled standard issue containing the same required fields.
The contributor must inspect and submit it using their own GitHub identity.
Incomplete free-form issues are returned for clarification and cannot enter a
published catalog.

An issue is a co-creation proposal, not an active Skill. CAUSE never downloads
raw issues, pull-request branches, or unreviewed content.

## Define the Trait scope

The broad **Trait class** on the Task page only prefilters relevant Skills. It
does not define scientific applicability.

A Trait-specific Add submission must provide only:

1. a specific Trait name or search term;
2. applicability: `Exact trait only` or `Trait and descendants`;
3. scientific scope and limitations within the Rule, Example, or Pitfall form.

Use the most specific reusable Trait name for which the submitted content is
valid. `Exact trait only` is the default meaning. Choose
`Trait and descendants` only when the content remains valid for the named Trait
and all narrower Traits beneath it.

Maintainers resolve the submitted search term against EFO during review. Before
publication they record the preferred label, accession, canonical term URL,
ontology version, normalized applicability, and scope rationale in the catalog.
Contributors are not expected to supply or validate these release fields.

## Scientific requirements

Every Comment or Add submission must provide:

1. the smallest reusable scientific change;
2. public evidence supporting material claims;
3. intended scope, limitations, and uncertainty;
4. related or potentially conflicting item IDs when known;
5. confirmation that the contributor has the right to share the material.

Do not submit prompts, runtime commands, tool instructions, credentials,
private data, patient-level data, local paths, or MCP configuration.

## Maintainer publication work

Maintainers translate accepted Rule, Example, and Pitfall submissions into
versioned Skills. They must:

1. group accepted Trait-specific items by compatible Trait scope and scientific
   purpose, assigning a stable `skillId` and initial version when publishing a
   new Skill;
2. preserve all published General Skills item IDs and Trait-specific Skill IDs;
3. keep every published Trait scope immutable within a Skill version;
4. record the issue, pull request, contributor profile, reviewer profile, and
   publication version;
5. keep structured content, compiled files, manifests, the Trait-specific
   catalog, and its version/path/SHA-256 anchor in `releases.json` atomic;
6. run `npm test` and request review from a different GitHub user.

For the General Skills v0.1.0 compatibility contract, maintainers must also:

1. assign new monotonically increasing IDs (`GP-####`, `PF-####`, or
   `EX-####`);
2. keep `bundle/knowledge.json`, `bundle/provenance.json`, both compiled
   Markdown files, `bundle/manifest.json`, and `releases.json` consistent;
3. increase `releaseSequence` for every promoted General Skills release and
   update `generalVersion` according to [VERSIONING.md](VERSIONING.md).

The fixed General Skills runtime files remain:

- `v2g_inference_rules.md` — active General Rules plus active General Pitfalls;
- `v2g_inference_examples.md` — active General Examples.

Generate them with compiler v1. Never hand-edit them independently of
`bundle/knowledge.json`.

## Review and acceptance

Machines verify structure, deterministic compilation, hashes, file sizes,
index consistency, and traceability fields. A qualified person verifies
scientific correctness, evidence quality, Trait scope, uncertainty, and the
effect on V2G inference.

The contributor and independent reviewer must be different GitHub users. The
reviewer must approve the exact pull-request commit after CI passes. New commits
after approval require a fresh review.

Merge history is retained. Rollback publishes a later reviewed version that
points back to a verified scientific state; it never deletes history.

## Stable identities

Within General Skills:

- Rules use `GP-####` IDs.
- Pitfalls use `PF-####` IDs.
- Examples use `EX-####` IDs.
- `KL-####` is reserved for legacy compatibility.

IDs are never reused. Retired items remain in structured knowledge with a
tombstone. Active cross-references must point to active items.

Trait-specific Skill IDs are repository-wide stable slugs. Each published Skill
version carries its own immutable Trait scope and content manifest.

## License gate

The repository owner must choose an explicit repository/content license and
document inbound contribution terms before third-party scientific text is
merged. Issues may be discussed before that decision, but acceptance must wait.
