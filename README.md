# DPR Solution Infrastructure

This repository is wired for a monorepo with `apps/frontend`, `apps/backend`, and `packages/db` coming from other workers.

Local bootstrap:

1. Copy `.env.example` to `.env` and replace the placeholder secrets.
2. Run `docker compose up --build`.
3. Keep the backend `/health` endpoint and the frontend `/` route available for health checks.

Deployment:

- See [`infra/coolify.md`](infra/coolify.md) for the minimal Coolify setup.
- GitHub Actions validation lives in [`.github/workflows/ci.yml`](.github/workflows/ci.yml).
