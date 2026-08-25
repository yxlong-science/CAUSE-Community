# CAUSE Community

CAUSE Community is the public, independently versioned home for the scientific
knowledge that guides CAUSE variant-to-gene (V2G) reasoning.

This repository is intentionally separate from the CAUSE application source,
runtime state, model configuration, MCP configuration, credentials, and
research outputs. It contains scientific guidance only.

## Repository layout

- `bundle/knowledge.json` — structured Rules, Pitfalls, and Examples.
- `bundle/v2g_inference_rules.md` — compiled runtime Rules and Pitfalls.
- `bundle/v2g_inference_examples.md` — compiled runtime Examples.
- `bundle/manifest.json` — hashes and counts for the synchronized baseline.
- `bundle/versions/` — immutable community releases created by CAUSE.
- `schema/` — the public structured-content contract.
- `scripts/validate.mjs` — dependency-free integrity validation.

The initial bundle is synchronized byte-for-byte from the CAUSE built-in V2G
knowledge. Future community releases must preserve stable item IDs, pass
validation, and receive independent review.

## Validate locally

```bash
npm test
```

## Contribute

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [VERSIONING.md](VERSIONING.md)
before proposing changes. Never add secrets, API keys, local paths, MCP
configuration, patient data, or generated research artifacts.

No software or content license has been selected yet. A license should be added
only after the repository owner makes that explicit choice.
