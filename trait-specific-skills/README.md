# Trait-specific Skills catalog

This directory is the publication root for reviewed Trait-specific Skills.
It is parallel to, and does not replace, the General Skills `bundle/`
compatibility contract. The stable entry in `releases.json` binds this catalog
by version, repository-relative path, and SHA-256 before CAUSE can read it.

`catalog.json` contains only published Trait-specific Skill versions. An empty
catalog means that CAUSE uses General Skills unless a later sync discovers a
reviewed Trait-specific Skill.

Community contributors add only a Rule, Example, or Pitfall with a specific
Trait name and applicability. Maintainers resolve the official EFO metadata,
group compatible accepted items, assign the stable `skillId` and version, and
build the published Skill package represented here.

## Published package layout

```text
trait-specific-skills/
  catalog.json
  skills/
    <skillId>/
      versions/
        <skillVersion>/
          manifest.json
          v2g_inference_rules.md
          v2g_inference_examples.md
          knowledge.json
          provenance.json
          SKILL.md
```

The stable release index first anchors `catalog.json`. The catalog then points
to immutable version manifests using repository-relative paths and SHA-256
hashes. Each manifest binds the exact byte count and SHA-256 of the five fixed
package files. No index points to an issue, branch, or unreviewed pull request.

The manifest contract is `cause-trait-specific-skill/v1`. Its exact files are:

- `knowledge.json` — structured Rules, Examples, and Pitfalls using
  `cause-inference-items/v1`; item IDs are interpreted within the published
  `skillId` and `skillVersion` namespace;
- `provenance.json` — item-level public contribution and independent-review
  provenance using `cause-trait-specific-skill-provenance/v1`;
- `v2g_inference_rules.md` — runtime Rules and Pitfalls;
- `v2g_inference_examples.md` — runtime Examples;
- `SKILL.md` — the reviewed Skill instructions that reference both fixed
  runtime Markdown filenames.

## Required Trait scope

Every published Skill records:

- EFO preferred label;
- EFO accession;
- canonical EFO term URL;
- EFO ontology version or release date;
- applicability: `exact` or `include-descendants`;
- a concise scope rationale.

`traitClassHints` uses the same seven controlled Trait class IDs as the CAUSE
Task page. Maintainers derive at least one hint from the reviewed Trait scope;
contributors do not set it. These broad labels never replace or widen the
published Trait scope.

No Trait-specific Skill may be added to `catalog.json` until its manifest,
five package files, structured content, provenance, deterministic validation,
and independent scientific review pass CI. Updating the catalog also requires
updating its `catalogVersion` and the catalog SHA-256 in `releases.json`.
