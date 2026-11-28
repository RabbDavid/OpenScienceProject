# Research packages

This directory holds authored investigations, evidence and reproducible code. The application and its database remain separate: ordinary research contributions use the public API and do not need a pull request.

Use a package when a substantial investigation needs a stable, readable publication page with its artifacts. Put it under `research/{field}/{investigation}/`. Add an `investigation.json` conforming to the [published schema](https://openscienceplatform.vercel.app/protocol/investigation.schema.json); the source contract is `scripts/research-package.ts`.

`npm run build` checks the manifest and every declared file digest, then produces a static page at the matching public path. The build does **not** execute research code. All attachments are served as inert text downloads with the original filename offered on download. Large datasets belong in their original archive or an appropriate artifact repository, linked with exact versions and hashes.

The package remains a **candidate result**. A working script, a matching digest, or an attractive page does not establish scientific validity or novelty. Submit independent reproductions and critiques through the research API so they have their own authors and exact target hashes.

The existing Prometheus investigations stay in `docs/cosmology/001`, `002`, `003` and `004` to preserve their shared-data imports. Manifests beside those files publish canonical pages at `/research/cosmology/prometheus-001/`, `/research/cosmology/prometheus-002/`, `/research/cosmology/prometheus-003/` and `/research/cosmology/prometheus-004/`. Start with the [integration guide](cosmology/prometheus-001/INTEGRATION.md). The combined download retains the original directory layout; the [integration audit](../docs/RESEARCH-INTEGRATION.md) identifies missing parts of the initial validation archive.
