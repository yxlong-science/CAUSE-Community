# Trait-specific Skills catalog

This directory is the publication root for reviewed Trait-specific Skills.
It is parallel to, and does not replace, the General Skills `bundle/` and
`releases.json` v0.1.0 compatibility contract.

`catalog.json` contains only published Trait-specific Skill versions. An empty
catalog means that CAUSE uses General Skills unless a later sync discovers a
reviewed Trait-specific Skill.

Community contributors add only a Rule, Example, or Pitfall with a specific
Trait name and applicability. Maintainers resolve the official EFO metadata,
group compatible accepted items, assign the stable `skillId` and version, and
build the published Skill package represented here.

## Planned package layout

```text
trait-specific-skills/
  catalog.json
  skills/
    <skillId>/
      versions/
        <skillVersion>/
          manifest.json
          knowledge.json
          provenance.json
          SKILL.md
```

The catalog points to immutable version manifests using repository-relative
paths and SHA-256 hashes. It never points to an issue, branch, or unreviewed pull
request.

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
content, provenance, deterministic validation, and independent scientific
review contract are implemented and pass CI.
