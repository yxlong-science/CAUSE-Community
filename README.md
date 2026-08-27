# <img src="./assets/cause-community-lockup.svg" alt="CAUSE Community — Community-driven AI-co-scientist Unified Selection of Effectors" width="560">

CAUSE Community is the public co-creation and independently versioned home for
CAUSE **V2G Inference Skills**.

CAUSE uses two complementary types of Skills:

- **General Skills** contain the official Rules, Examples, and Pitfalls loaded
  for every Task.
- **Trait-specific Skills** contain reviewed Rules, Examples, and Pitfalls for
  a defined Trait scope and are loaded only when selected.

For each Task, CAUSE combines the General Skills with zero or more selected
Trait-specific Skills and records the exact versions used.

```text
General Skills + selected Trait-specific Skills
                         ↓
            Task V2G Inference Skills
```

This repository is physically separate from the CAUSE application, runtime
state, MCP configuration, credentials, and research outputs. It contains only
versioned V2G Inference Skills and their review records.

## Co-create with CAUSE Community

### General Skills

The official General Skills are published as reviewed
[GitHub Releases](https://github.com/yxlong-science/CAUSE-Community/releases).
They are not edited directly through the CAUSE application. Anyone can
[Comment on General Skills](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=comment-correction.yml)
to question, correct, narrow, or suggest retirement of a published General
Skills Rule,
Example, or Pitfall. Maintainers decide whether an accepted Comment belongs in
a later General Skills release.

### Trait-specific Skills

Anyone can add a candidate Trait-specific item through a structured co-creation
form:

- [Add a Trait-specific Rule](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-rule.yml)
- [Add a Trait-specific Example](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-example.yml)
- [Add a Trait-specific Pitfall](https://github.com/yxlong-science/CAUSE-Community/issues/new?template=propose-pitfall.yml)

Every Add submission provides a specific Trait name or search term and chooses
whether the content applies to that exact Trait only or also to its descendants.
Contributors co-create only the Rule, Example, or Pitfall; they do not supply
release metadata. Maintainers resolve the official EFO term, organize accepted
items into Trait-specific Skills, and assign each published Skill its stable
`skillId` and version. An Add submission is a public, traceable proposal; it
becomes available to CAUSE only after scientific review, validation, and
publication.

CAUSE can open a fully prefilled issue from its Add or Comment action. The user
reviews that issue and submits it with their own GitHub identity. Blank issues
remain enabled for this application route; maintainers reject incomplete
free-form submissions that do not contain the same required fields as the
structured forms.

## Trait class and Trait scope

These terms have different purposes and must not be used interchangeably:

- **Trait class** is the broad Task-page prefilter used to make relevant Skills
  easier to find. It is not the scientific boundary of a Skill.
- **Trait scope** is the precise scientific applicability of a Trait-specific
  Skill. A contributor supplies the Trait name and applicability. During review
  and publication, maintainers resolve and record the EFO preferred label,
  accession, canonical term URL, ontology version, and normalized applicability:
  `exact` or `include-descendants`.

During publication, maintainers choose the most specific reusable EFO concept
for which every Rule, Example, and Pitfall in the Skill remains valid. They do
not widen the Trait scope merely because it belongs to the Trait class shown on
the Task page.

## Publication and synchronization

```text
Structured GitHub Comment or Add submission
    ↓ public discussion and scientific review
Reviewed pull request
    ↓ deterministic validation and integrity checks
Published General Skills release or Trait-specific Skill version
    ↓ Sync Community
Verified local Skills catalog
    ↓ explicit Task selection
Task snapshot with exact Skill versions
```

`releases.json` exposes the reviewed General Skills stable channel and the
version, path, and SHA-256 of the published Trait-specific Skills catalog. Its
current General `bundle/` contract remains the official General Skills v0.1.0
release and remains backward compatible.

`trait-specific-skills/catalog.json` is the separate catalog of published
Trait-specific Skills. **Sync Community** updates the General Skills and the
available Trait-specific Skills catalog; it does not load every Trait-specific
Skill into a Task. A user selects the needed Skills, and the new Task records
their exact versions. Running and resumed Tasks never change after a sync.

Raw issues, pull-request branches, and unreviewed content are never loaded by
CAUSE. Failed or offline synchronization leaves the last verified local Skills
intact.

## Repository layout

- `releases.json` — stable General Skills pointer plus the integrity anchor for
  the published Trait-specific Skills catalog.
- `bundle/knowledge.json` — structured General Rules, Pitfalls, and Examples.
- `bundle/provenance.json` — origin and accepted-contribution links for General
  items.
- `bundle/v2g_inference_rules.md` — compiled General Rules and Pitfalls.
- `bundle/v2g_inference_examples.md` — compiled General Examples.
- `bundle/manifest.json` — General Skills release metadata and file integrity.
- `trait-specific-skills/catalog.json` — published Trait-specific Skills index.
- `trait-specific-skills/README.md` — Trait-specific Skill package contract.
- `schema/cause-trait-specific-skill-manifest-v1.schema.json` — immutable
  package manifest contract.
- `schema/cause-trait-specific-skill-provenance-v1.schema.json` — item-level
  Trait-specific provenance contract.
- `schema/` — public JSON contracts.
- `scripts/compiler.mjs` — deterministic General Skills compiler v1.
- `scripts/validate.mjs` — dependency-free General Skills and release validation.

The two General Markdown filenames are a compatibility contract with the
frozen PI `SKILL.md` and must not be renamed.

## Validate locally

```bash
npm test
```

Read [CONTRIBUTING.md](CONTRIBUTING.md),
[SUBMISSION_FLOW.md](SUBMISSION_FLOW.md), and [VERSIONING.md](VERSIONING.md)
before contributing or publishing a change.

Never add secrets, API keys, local paths, MCP configuration, patient data,
private datasets, or generated research artifacts.

No software or content license has been selected yet. Third-party scientific
text must not be merged until the repository owner selects a license and
documents inbound contribution terms.
